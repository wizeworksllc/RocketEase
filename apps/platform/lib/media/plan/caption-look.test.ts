/*
 * A caption look is plan data: it must survive the schema, and changing it must
 * stale the render (an assembly) without touching a single shot (a take).
 */
import { describe, expect, it } from "vitest";
import { readBrandKit } from "@/lib/brand/read";
import { currentFingerprints, renderStatuses } from "@/lib/media/compose/fingerprint";
import { parsePlan, readPlan } from "./schema";
import { starterPlan } from "./starter";
import type { AdPlan, CaptionLook } from "./types";

const kit = readBrandKit({});
// Built once: starter overlay ids are generated, and the fingerprint covers them.
const BASE: AdPlan = {
  ...starterPlan({ objective: "sales", title: "Spring", placements: ["meta_reels_9x16"], headline: "Half price", cta: "Shop now", assetId: "clip1" }),
  audio: { voiceoverAssetId: "vo1", duckDb: 12, musicGainDb: -18 },
  captions: { burnIn: true, language: "en" },
};
const videoPlan = (): AdPlan => structuredClone(BASE);
const withLook = (p: AdPlan, look: CaptionLook | undefined): AdPlan => ({ ...p, captions: { ...p.captions!, look } });
const fp = (p: AdPlan) => [...currentFingerprints(p, kit).values()][0];

describe("caption look in the plan schema", () => {
  it("parses a plan without a look exactly as before", () => {
    const plan = readPlan(JSON.parse(JSON.stringify(videoPlan())));
    expect(plan?.captions).toEqual({ burnIn: true, language: "en" });
    expect(plan?.captions && "look" in plan.captions && plan.captions.look !== undefined).toBe(false);
  });

  it("round-trips a look", () => {
    const look: CaptionLook = { style: "word", position: "top", size: "large" };
    const plan = readPlan(JSON.parse(JSON.stringify(withLook(videoPlan(), look))));
    expect(plan?.captions?.look).toEqual(look);
  });

  it("coerces a bad look rather than dropping the whole plan", () => {
    const raw = { ...videoPlan(), captions: { burnIn: true, language: "en", look: { style: "neon", position: "top" } } };
    const parsed = parsePlan(raw);
    expect("plan" in parsed && parsed.plan.captions?.look).toEqual({ style: "bold", position: "top", size: "medium" });
  });
});

describe("caption look and the render fingerprint", () => {
  it("changing only the look stales the render", () => {
    const before = videoPlan();
    before.renders = [{ placement: "meta_reels_9x16", variantId: "base", assetId: "cut1", fingerprint: fp(before), renderedAt: "2026-11-30T00:00:00Z" }];
    const after = withLook(before, { style: "clean", position: "middle", size: "small" });
    expect(renderStatuses(after, kit)[0].state).toBe("stale");
  });

  it("does not touch a single shot — re-rendering is assembly, never a new take", () => {
    const before = videoPlan();
    const after = withLook(before, { style: "word", position: "top", size: "large" });
    expect(after.shots).toBe(before.shots);
    expect(after.audio).toBe(before.audio);
  });

  it("the default look, written out, is the same render as no look at all", () => {
    expect(fp(withLook(videoPlan(), { style: "bold", position: "bottom", size: "medium" }))).toBe(fp(videoPlan()));
  });

  it("switching burn-in off stales the render too", () => {
    const off = { ...videoPlan(), captions: { burnIn: false, language: "en" } };
    expect(fp(off)).not.toBe(fp(videoPlan()));
  });
});
