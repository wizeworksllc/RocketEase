import { afterEach, describe, expect, it, vi } from "vitest";
import { choosePrivacy, clip, photoBody, videoBody } from "./publish";
import type { PublishRequest } from "../types";

const img = (n: number) => ({ url: `https://acct.blob.core.windows.net/media/${n}.jpg`, ownedUrl: `https://app.rocketease.com/m/t${n}`, mimeType: "image/jpeg" });
const req = (text: string, media = [img(1), img(2)]): PublishRequest => ({ text, media, format: "carousel", idempotencyKey: "k" }) as unknown as PublishRequest;

function creatorInfo(options: string[]) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ data: { privacy_level_options: options }, error: { code: "ok" } }), { status: 200, headers: { "content-type": "application/json" } }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
afterEach(() => vi.unstubAllGlobals());

describe("tiktok photo post body", () => {
  it("keeps the title within 90, puts the caption in description, sends no duet/stitch, pulls from our domain", () => {
    const long = `${"Launch day ".repeat(20)}\nSecond line`;
    const b = photoBody(req(long), "SELF_ONLY", { disableDuet: true, disableStitch: true });
    expect(b.post_info.title.length).toBeLessThanOrEqual(90);
    expect(b.post_info.description).toBe(long.trim());
    expect(b.post_info).not.toHaveProperty("disable_duet");
    expect(b.post_info).not.toHaveProperty("disable_stitch");
    expect(b.source_info.photo_images).toEqual(["https://app.rocketease.com/m/t1", "https://app.rocketease.com/m/t2"]);
  });

  it("video keeps its 2200 title and duet/stitch", () => {
    const v = { url: "https://x/v.mp4", ownedUrl: "https://app.rocketease.com/m/v", mimeType: "video/mp4" };
    const b = videoBody(req("hi", [v]), "SELF_ONLY", { disableDuet: true }, v);
    expect(b.post_info).toMatchObject({ title: "hi", disable_duet: true });
    expect(b.source_info.video_url).toBe("https://app.rocketease.com/m/v");
  });

  it("never splits a surrogate pair", () => {
    expect(clip(`${"a".repeat(89)}😀`, 90)).toBe("a".repeat(89));
  });
});

describe("tiktok privacy", () => {
  it("an unaudited app posts SELF_ONLY and refuses anything wider", async () => {
    creatorInfo(["PUBLIC_TO_EVERYONE", "SELF_ONLY"]);
    expect(await choosePrivacy("tok", undefined, { audited: false })).toBe("SELF_ONLY");
    await expect(choosePrivacy("tok", "PUBLIC_TO_EVERYONE", { audited: false })).rejects.toMatchObject({ providerCode: "unaudited_client_can_only_post_to_private_accounts" });
  });

  it("refuses a level the account does not offer", async () => {
    creatorInfo(["FOLLOWER_OF_CREATOR", "SELF_ONLY"]);
    await expect(choosePrivacy("tok", undefined, { audited: true })).rejects.toMatchObject({ providerCode: "privacy_level_option_mismatch" });
  });
});

describe("tiktok errors in our words", () => {
  it("says what to do when an unaudited app meets a public account", async () => {
    const { mapTikTokError } = await import("./client");
    const e = mapTikTokError(403, { error: { code: "unaudited_client_can_only_post_to_private_accounts", message: "Please review our integration guidelines" } });
    expect(e).toMatchObject({ category: "permission", providerCode: "unaudited_client_can_only_post_to_private_accounts" });
    expect(e.message).toMatch(/private TikTok account/);
  });
});
