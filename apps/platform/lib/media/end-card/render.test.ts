import sharp from "sharp";
import { describe, expect, it } from "vitest";
import type { BrandKit } from "@/lib/brand/types";
import { readBrandKit } from "@/lib/brand/read";
import { logoLuminance, paletteFor, renderEndCard } from "./render";
import { defaultEndCard, followHandle, readEndCard, videoEndCard } from "./settings";

const square = (hex: string) => sharp({ create: { width: 200, height: 200, channels: 4, background: hex } }).png().toBuffer();

function kitWith(logos: { role: string; key: string }[], channels: { network: string; handle: string }[] = []): BrandKit {
  return readBrandKit({ brandKit: { identity: { website: "https://www.wizelens.com/" }, visual: { logos }, channels } })!;
}

const settings = { ...defaultEndCard(null), cta: "Try it free", link: "wizelens.com/free" };

describe("end card settings", () => {
  it("defaults the link from the kit's website, shown the way a person types it", () => {
    expect(defaultEndCard(kitWith([])).link).toBe("wizelens.com");
  });

  it("reads a stored card field by field and drops what it cannot read", () => {
    const s = readEndCard({ endCard: { cta: "  Try it free ", holdMs: 9999, background: "white", on: false } }, null);
    expect(s).toMatchObject({ cta: "Try it free", holdMs: 2500, background: "white", on: false, follow: true });
  });

  it("lets one video switch the card off or say its own line, else follows the brand", () => {
    const brand = { ...defaultEndCard(null), cta: "Try it free" };
    expect(videoEndCard(null, brand)).toEqual({});
    expect(videoEndCard(null, { ...brand, on: false })).toBeNull();
    expect(videoEndCard({ on: false, cta: "x" }, brand)).toBeNull();
    expect(videoEndCard({ on: true, cta: " Book a demo " }, { ...brand, on: false })).toEqual({ cta: "Book a demo" });
  });

  it("takes the Instagram handle for Reels and has none for a network with no handle", () => {
    const kit = kitWith([], [{ network: "instagram", handle: "@wizeworks" }, { network: "tiktok", handle: "wizeworks" }]);
    expect(followHandle(kit, "meta")).toBe("@wizeworks");
    expect(followHandle(kit, "tiktok")).toBe("@wizeworks");
    expect(followHandle(kit, "youtube")).toBeNull();
  });
});

describe("renderEndCard", () => {
  it("draws the brand name as type when the kit has no logo", async () => {
    const card = await renderEndCard({ kit: null, settings, cta: settings.cta, brandName: "WizeLens", placement: "meta_reels_9x16", readLogo: async () => null });
    expect(card.logo).toBe("name");
    expect(card.lines).toEqual(["WizeLens", "Try it free", "wizelens.com/free"]);
    const meta = await sharp(card.png).metadata();
    expect([meta.width, meta.height]).toEqual([1080, 1920]);
  });

  it("skips a stacked logo nobody could see on black and uses the next one that can be seen", async () => {
    const files: Record<string, Buffer> = { dark: await square("#111111"), light: await square("#f5f5f5") };
    const kit = kitWith([{ role: "stacked", key: "dark" }, { role: "horizontal", key: "light" }], [{ network: "instagram", handle: "wizeworks" }]);
    const card = await renderEndCard({ kit, settings, cta: "Try it free", brandName: "WizeLens", placement: "meta_reels_9x16", readLogo: async (k) => files[k] ?? null });
    expect(card.logo).toBe("horizontal");
    expect(card.lines).toContain("Follow @wizeworks for more");
  });

  it("keeps the user's order: stacked first when it can be seen", async () => {
    const light = await square("#f5f5f5");
    const kit = kitWith([{ role: "primary", key: "a" }, { role: "stacked", key: "b" }]);
    const card = await renderEndCard({ kit, settings, cta: "", brandName: "WizeLens", placement: "tiktok_infeed_9x16", readLogo: async () => light });
    expect(card.logo).toBe("stacked");
    expect(card.lines).toEqual(["wizelens.com/free"]);
  });

  it("draws a last-frame card on a see-through dark scrim", async () => {
    const card = await renderEndCard({ kit: null, settings: { ...settings, background: "last_frame" }, cta: "Go", brandName: "W", placement: "youtube_shorts_9x16", readLogo: async () => null });
    const { data } = await sharp(card.png).extract({ left: 0, top: 0, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
    expect(data[3]).toBeGreaterThan(100);
    expect(data[3]).toBeLessThan(200);
  });

  it("measures logo brightness and picks type that contrasts with a brand colour", async () => {
    expect(await logoLuminance(await square("#ffffff"))).toBeGreaterThan(0.9);
    const kit = readBrandKit({ brandKit: { visual: { palette: [{ role: "primary", hex: "#fde047", name: "Yellow" }] } } });
    expect(paletteFor(kit, "brand").text).toBe("#0a0a0a");
  });
});
