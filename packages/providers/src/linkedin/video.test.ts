import { afterEach, describe, expect, it, vi } from "vitest";
import { mapLinkedInError } from "./client";
import { uploadVideo } from "./video";

/* Shapes from the Videos API page (initializeUpload, part PUT with ETag, finalizeUpload, GET status). */
const ORG = "urn:li:organization:123";
const URN = "urn:li:video:C5505AQH";
const MB = 1024 * 1024;
const FAST = { everyMs: 0, tries: 5 };

function stub(size: number, statuses: string[]) {
  const calls: { url: string; method: string; body?: string; bytes?: number }[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = typeof init?.body === "string" ? init.body : undefined;
    calls.push({ url, method, body, bytes: init?.body instanceof Uint8Array ? init.body.byteLength : undefined });
    const json = (b: unknown, headers: Record<string, string> = {}) => new Response(JSON.stringify(b), { status: 200, headers: { "content-type": "application/json", ...headers } });
    if (url.startsWith("https://files.example")) return new Response(new Uint8Array(size));
    if (url.includes("action=initializeUpload")) return json({ value: { video: URN, uploadToken: "tok-1", uploadInstructions: [{ uploadUrl: "https://up.example/1", firstByte: 0, lastByte: 4194303 }, { uploadUrl: "https://up.example/2", firstByte: 4194304, lastByte: size - 1 }] } });
    if (url.startsWith("https://up.example/")) return new Response(null, { status: 200, headers: { etag: `"etag-${url.slice(-1)}"` } });
    if (url.includes("action=finalizeUpload")) return json({});
    if (url.includes("/rest/videos/")) return json({ status: statuses.shift() ?? "AVAILABLE" });
    return new Response("{}", { status: 404 });
  }));
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("LinkedIn video upload", () => {
  it("sends the size, PUTs each part at its byte range, finalizes with the ETags in order, and waits for AVAILABLE", async () => {
    const calls = stub(5 * MB, ["PROCESSING", "AVAILABLE"]);
    expect(await uploadVideo("tok", ORG, "https://files.example/v.mp4", FAST)).toBe(URN);
    expect(JSON.parse(calls.find((c) => c.url.includes("initializeUpload"))!.body!)).toEqual({ initializeUploadRequest: { owner: ORG, fileSizeBytes: 5 * MB, uploadCaptions: false, uploadThumbnail: false } });
    expect(calls.filter((c) => c.url.startsWith("https://up.example/")).map((c) => c.bytes)).toEqual([4194304, 5 * MB - 4194304]);
    expect(JSON.parse(calls.find((c) => c.url.includes("finalizeUpload"))!.body!)).toEqual({ finalizeUploadRequest: { video: URN, uploadToken: "tok-1", uploadedPartIds: ["etag-1", "etag-2"] } });
    expect(calls.filter((c) => c.url.includes("/rest/videos/urn%3Ali%3Avideo"))).toHaveLength(2);
  });

  it("stops with a reason when LinkedIn cannot process the video", async () => {
    stub(5 * MB, ["PROCESSING_FAILED"]);
    await expect(uploadVideo("tok", ORG, "https://files.example/v.mp4", FAST)).rejects.toMatchObject({ category: "validation" });
  });

  it("refuses a file under LinkedIn's 75 KB floor before calling LinkedIn", async () => {
    const calls = stub(10 * 1024, []);
    await expect(uploadVideo("tok", ORG, "https://files.example/v.mp4", FAST)).rejects.toMatchObject({ category: "validation" });
    expect(calls.some((c) => c.url.includes("initializeUpload"))).toBe(false);
  });

  it("says which field LinkedIn rejected instead of only 'see errorDetails'", () => {
    const e = mapLinkedInError(400, { message: "Invalid param. Please see errorDetails for more information.", errorDetails: { inputErrors: [{ code: "MISSING_FIELD", description: "Field is required", input: { inputPath: { fieldPath: "/fileSizeBytes" } } }] } });
    expect(e.message).toBe("Invalid param. Please see errorDetails for more information. (MISSING_FIELD: Field is required: field /fileSizeBytes)");
    expect(e.category).toBe("validation");
  });
});
