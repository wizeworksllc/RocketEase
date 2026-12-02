import { describe, expect, it, vi } from "vitest";
import { EPIDEMIC_BASE, epidemicCatalog, epidemicPlatform, peaksFromWaveform, toTrack } from "./epidemic";
import { MusicError } from "./types";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const raw = { id: "a1", title: "Open Road", mainArtists: ["Lumen"], length: 161, bpm: 112, moods: [{ name: "Upbeat" }], genres: [{ name: "Pop" }], hasVocals: false, images: { S: "https://img/s.jpg" } };

describe("toTrack", () => {
  it("maps the documented fields", () => {
    expect(toTrack(raw)).toEqual({ id: "a1", title: "Open Road", artists: ["Lumen"], lengthSeconds: 161, bpm: 112, moods: ["Upbeat"], genres: ["Pop"], hasVocals: false, coverUrl: "https://img/s.jpg" });
  });
  it("reads a length past an hour as milliseconds rather than trusting it", () => {
    expect(toTrack({ ...raw, length: 161_000 }).lengthSeconds).toBe(161);
  });
});

describe("peaksFromWaveform", () => {
  it("turns min/max pairs into normalised peaks", () => {
    expect(peaksFromWaveform([-10, 20, -40, 5, -5, 5, 0, 1], 2)).toEqual([1, 0.125]);
  });
});

describe("epidemicCatalog", () => {
  it("browses without a term and searches with one, with the key as a Bearer token", async () => {
    const f = vi.fn(async () => json({ tracks: [raw], links: { next: null } }));
    const c = epidemicCatalog("epidemic_live_x", f as unknown as typeof fetch);
    await c.search({ moodId: "happy", instrumental: true });
    await c.search({ term: "summer" });
    const [browse, search] = f.mock.calls.map((call) => (call as unknown as [string, RequestInit]));
    expect(browse[0]).toBe(`${EPIDEMIC_BASE}/v0/tracks?limit=30&offset=0&mood=happy&vocalType=NONE`);
    expect(search[0]).toContain("/v0/tracks/search?");
    expect(search[0]).toContain("term=summer");
    expect((browse[1].headers as Record<string, string>).Authorization).toBe("Bearer epidemic_live_x");
  });

  it("says out-of-credits in its own category", async () => {
    const c = epidemicCatalog("k", (async () => json({ message: "Out of credits, top up or upgrade" }, 402)) as unknown as typeof fetch);
    await expect(c.preview("a1")).rejects.toMatchObject({ category: "out_of_credits" });
    await expect(c.preview("a1")).rejects.toBeInstanceOf(MusicError);
  });

  it("fetches the signed download URL exactly as given", async () => {
    const signed = "https://pdn.epidemicsound.com/x.mp3?sig=abc";
    const f = vi.fn(async (url: string) => (url === signed ? new Response(new Uint8Array([1, 2, 3])) : json({ url: signed, expires: "2026-12-02T00:00:00Z" })));
    const file = await epidemicCatalog("k", f as unknown as typeof fetch).download("a1");
    expect(f.mock.calls[0][0]).toBe(`${EPIDEMIC_BASE}/v0/tracks/a1/download?format=mp3&quality=high`);
    expect(f.mock.calls[1][0]).toBe(signed);
    expect(file).toEqual({ bytes: Buffer.from([1, 2, 3]), mimeType: "audio/mpeg" });
  });

  it("reports an export with the user key and the network's name", async () => {
    const f = vi.fn(async () => new Response(null, { status: 204 }));
    await epidemicCatalog("k", f as unknown as typeof fetch).reportExport!({ trackIds: ["a1"], network: "instagram", userKey: "ws_1" });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`${EPIDEMIC_BASE}/v0/usage`);
    expect((init.headers as Record<string, string>)["x-partner-user-id"]).toBe("ws_1");
    expect(JSON.parse(String(init.body))).toEqual({ eventType: "EXPORTED", platform: "INSTAGRAM", trackIds: ["a1"] });
  });
});

it("names networks Epidemic knows, and OTHER for the rest", () => {
  expect(epidemicPlatform("x")).toBe("TWITTER");
  expect(epidemicPlatform("linkedin")).toBe("OTHER");
});
