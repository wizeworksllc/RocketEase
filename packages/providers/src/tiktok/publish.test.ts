import { afterEach, describe, expect, it, vi } from "vitest";
import { clip, photoBody, videoBody } from "./publish";
import { photoDraftBody, videoDraftBody } from "./bodies";
import { checkAgainstCreator } from "./creator";
import { commercialLabel, tiktokSettingsIssues, type TikTokCreatorInfo } from "./post-fields";
import type { PublishRequest } from "../types";

const img = (n: number) => ({ url: `https://acct.blob.core.windows.net/media/${n}.jpg`, ownedUrl: `https://app.rocketease.com/m/t${n}`, mimeType: "image/jpeg" });
const req = (text: string, media = [img(1), img(2)]): PublishRequest => ({ text, media, format: "carousel", idempotencyKey: "k" }) as unknown as PublishRequest;

const creator = (privacyOptions: string[], extra: Partial<TikTokCreatorInfo> = {}): TikTokCreatorInfo => ({ nickname: "WizeWorks", privacyOptions, commentDisabled: false, duetDisabled: false, stitchDisabled: false, maxVideoSeconds: 600, ...extra });
afterEach(() => vi.unstubAllGlobals());

describe("tiktok photo post body", () => {
  it("keeps the title within 90, puts the caption in description, sends no duet/stitch, pulls from our domain", () => {
    const long = `${"Launch day ".repeat(20)}\nSecond line`;
    const b = photoBody(req(long), "SELF_ONLY", { allowDuet: true, allowStitch: true });
    expect(b.post_info.title.length).toBeLessThanOrEqual(90);
    expect(b.post_info.description).toBe(long.trim());
    expect(b.post_info).not.toHaveProperty("disable_duet");
    expect(b.post_info).not.toHaveProperty("disable_stitch");
    expect(b.source_info.photo_images).toEqual(["https://app.rocketease.com/m/t1", "https://app.rocketease.com/m/t2"]);
  });

  it("video keeps its 2200 title and duet/stitch", () => {
    const v = { url: "https://x/v.mp4", ownedUrl: "https://app.rocketease.com/m/v", mimeType: "video/mp4" };
    const b = videoBody(req("hi", [v]), "SELF_ONLY", { allowDuet: true }, v);
    expect(b.post_info).toMatchObject({ title: "hi", disable_duet: false, disable_stitch: true, disable_comment: true });
    expect(b.source_info.video_url).toBe("https://app.rocketease.com/m/v");
  });

  it("never splits a surrogate pair", () => {
    expect(clip(`${"a".repeat(89)}😀`, 90)).toBe("a".repeat(89));
  });
});

describe("tiktok privacy", () => {
  it("never picks a privacy for the person", () => {
    expect(() => checkAgainstCreator(creator(["SELF_ONLY"]), {}, undefined, false)).toThrow(expect.objectContaining({ providerCode: "privacy_level_required" }));
    expect(checkAgainstCreator(creator(["SELF_ONLY"]), { privacy: "SELF_ONLY" }, undefined, false)).toBe("SELF_ONLY");
  });

  it("an unaudited app refuses anything wider than Only me", () => {
    expect(() => checkAgainstCreator(creator(["PUBLIC_TO_EVERYONE", "SELF_ONLY"]), { privacy: "PUBLIC_TO_EVERYONE" }, undefined, false)).toThrow(expect.objectContaining({ providerCode: "unaudited_client_can_only_post_to_private_accounts" }));
  });

  it("refuses a level the account does not offer, and a video longer than it allows", () => {
    expect(() => checkAgainstCreator(creator(["FOLLOWER_OF_CREATOR"]), { privacy: "SELF_ONLY" }, undefined, true)).toThrow(expect.objectContaining({ providerCode: "privacy_level_option_mismatch" }));
    const long = { url: "u", mimeType: "video/mp4", durationSeconds: 700 };
    expect(() => checkAgainstCreator(creator(["SELF_ONLY"]), { privacy: "SELF_ONLY" }, long, true)).toThrow(expect.objectContaining({ providerCode: "video_too_long_for_creator" }));
  });
});

describe("tiktok post settings rules", () => {
  it("commercial content needs a choice, and branded content cannot be private", () => {
    expect(tiktokSettingsIssues({ privacy: "SELF_ONLY", commercial: true }).map((i) => i.code)).toEqual(["commercial_choice_required"]);
    expect(tiktokSettingsIssues({ privacy: "SELF_ONLY", commercial: true, brandedContent: true }).map((i) => i.code)).toEqual(["branded_content_private"]);
    expect(commercialLabel({ commercial: true, yourBrand: true })).toMatch(/Promotional content/);
    expect(commercialLabel({ commercial: true, yourBrand: true, brandedContent: true })).toMatch(/Paid partnership/);
  });

  it("a draft needs no privacy, and sends only title, description and source", () => {
    expect(tiktokSettingsIssues({ delivery: "draft" })).toEqual([]);
    const b = photoDraftBody(req(["Hello", "world"].join("\n")));
    expect(b).toMatchObject({ post_mode: "MEDIA_UPLOAD", post_info: { title: "Hello", description: ["Hello", "world"].join("\n") } });
    expect(b.post_info).not.toHaveProperty("privacy_level");
    expect(videoDraftBody({ url: "x", ownedUrl: "https://app.rocketease.com/m/v", mimeType: "video/mp4" })).toEqual({ source_info: { source: "PULL_FROM_URL", video_url: "https://app.rocketease.com/m/v" } });
  });

  it("commercial toggles reach TikTok only when switched on", () => {
    expect(photoBody(req("x"), "PUBLIC_TO_EVERYONE", { yourBrand: true }).post_info).toMatchObject({ brand_organic_toggle: false, brand_content_toggle: false });
    expect(photoBody(req("x"), "PUBLIC_TO_EVERYONE", { commercial: true, yourBrand: true }).post_info).toMatchObject({ brand_organic_toggle: true });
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
