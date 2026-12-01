/*
 * LinkedIn video upload, as the Videos API documents it (Microsoft Learn,
 * community-management/shares/videos-api, read 2026-12-01): initialize with
 * the file size, PUT each part at the byte range LinkedIn names, finalize with
 * every part's ETag in order, then wait until the video is AVAILABLE.
 */
import { ProviderError } from "../types";
import { li } from "./client";

type Part = { uploadUrl: string; firstByte: number; lastByte: number };
type VideoInit = { value: { video?: string; uploadToken?: string; uploadInstructions?: Part[] } };
type VideoStatus = "PROCESSING" | "PROCESSING_FAILED" | "AVAILABLE" | "WAITING_UPLOAD";

/** "File size: Between 75kb and 500MB" (Video File Size Specifications). */
export const LINKEDIN_VIDEO_BYTES = { min: 75 * 1024, max: 500 * 1024 * 1024 } as const;

const POLL = { everyMs: 3_000, tries: 40 };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** The ETag is the part id; the documented example drops the surrounding quotes. */
const partId = (etag: string | null) => etag?.replace(/^W\//, "").replace(/^"|"$/g, "") ?? "";

async function putParts(parts: Part[], bytes: Uint8Array): Promise<string[]> {
  const ids: string[] = [];
  for (const p of parts) {
    const res = await fetch(p.uploadUrl, { method: "PUT", headers: { "Content-Type": "application/octet-stream" }, body: bytes.slice(p.firstByte, p.lastByte + 1) });
    const id = partId(res.headers.get("etag"));
    if (res.status >= 400 || !id) throw new ProviderError(`LinkedIn video upload failed on bytes ${p.firstByte}-${p.lastByte} (${res.status})`, { category: "temporary" });
    ids.push(id);
  }
  return ids;
}

async function untilAvailable(token: string, urn: string, poll = POLL) {
  for (let i = 0; i < poll.tries; i++) {
    const { body } = await li<{ status?: VideoStatus }>(`/videos/${encodeURIComponent(urn)}`, token);
    if (body.status === "AVAILABLE") return;
    if (body.status === "PROCESSING_FAILED") throw new ProviderError("LinkedIn could not process this video. It takes MP4 files between 3 seconds and 30 minutes.", { category: "validation" });
    await wait(poll.everyMs);
  }
  throw new ProviderError("LinkedIn is still processing the video. Try again in a few minutes.", { category: "temporary" });
}

/** Uploads a video and returns its URN once LinkedIn can serve it. */
export async function uploadVideo(token: string, owner: string, url: string, poll = POLL): Promise<string> {
  const source = await fetch(url);
  const bytes = new Uint8Array((await source.arrayBuffer()) as ArrayBuffer);
  if (bytes.byteLength < LINKEDIN_VIDEO_BYTES.min || bytes.byteLength > LINKEDIN_VIDEO_BYTES.max) {
    throw new ProviderError("LinkedIn takes videos between 75 KB and 500 MB.", { category: "validation" });
  }
  const init = await li<VideoInit>("/videos?action=initializeUpload", token, {
    method: "POST",
    body: { initializeUploadRequest: { owner, fileSizeBytes: bytes.byteLength, uploadCaptions: false, uploadThumbnail: false } },
  });
  const { video, uploadToken, uploadInstructions } = init.body.value;
  if (!video || !uploadInstructions?.length) throw new ProviderError("LinkedIn did not return upload instructions", { category: "temporary" });
  const uploadedPartIds = await putParts(uploadInstructions, bytes);
  await li("/videos?action=finalizeUpload", token, { method: "POST", body: { finalizeUploadRequest: { video, uploadToken: uploadToken ?? "", uploadedPartIds } } });
  await untilAvailable(token, video, poll);
  return video;
}
