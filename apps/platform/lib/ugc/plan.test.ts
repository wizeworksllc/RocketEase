import { DEFAULT_CAPTION_LOOK } from "@/lib/media/plan/types";
import { describe, expect, it, vi } from "vitest";
import { parsePlan } from "@/lib/media/plan/schema";
import { cutawayArgs, speechArgs } from "./media";
import { buildUgcPlan, cutSeconds } from "./plan";
import { portraitPrompt } from "./portrait";
import { readUgcScript } from "./script-prompt";

// portrait.ts reads the library; the prompt under test does not.
vi.mock("@/db", () => ({ db: {} }));

const shots = [
  { lineId: "l1", text: "Your app is slow.", assetId: "clip1", ms: 2340, onCamera: true },
  { lineId: "l2", text: "One trace shows why.", assetId: "cut2", ms: 1870, onCamera: false },
];

describe("buildUgcPlan", () => {
  const plan = buildUgcPlan({ title: "Slow query", shots, captionSourceAssetId: "speech1", language: "en" });

  it("is a plan the schema accepts", () => {
    expect("plan" in parsePlan(plan)).toBe(true);
  });

  it("keeps every shot's exact length and kind", () => {
    expect(plan.shots.map((s) => [s.assetId, s.jobKind, s.trimDurationMs])).toEqual([
      ["clip1", "performance", 2340],
      ["cut2", "broll", 1870],
    ]);
    expect(cutSeconds(shots)).toBeCloseTo(4.21);
  });

  it("burns captions from the padded speech track, with no composited type", () => {
    expect(plan.captions).toEqual({ burnIn: true, look: DEFAULT_CAPTION_LOOK, language: "en", sourceAssetId: "speech1" });
    expect(plan.overlays).toEqual([]);
    expect(plan.hook).toBe("Your app is slow.");
    expect(plan.placements).toContain("meta_reels_9x16");
  });

  it("carries the video's caption choice: off means no burn-in, and the look is kept", () => {
    const look = { style: "word", position: "top", size: "large" } as const;
    const plan = buildUgcPlan({ title: "T", shots: [], captionSourceAssetId: null, language: "en", captions: { on: false, look } });
    expect(plan.captions).toEqual({ burnIn: false, look, language: "en" });
  });
});

describe("ffmpeg arguments", () => {
  const size = { width: 1080, height: 1920 };

  it("pushes in on a still and cuts to the line's exact length", () => {
    const a = cutawayArgs("image", "v.png", "vo.mp3", 2500, size);
    expect(a).toEqual(expect.arrayContaining(["-loop", "1", "-t", "2.500"]));
    expect(a.join(" ")).toContain("zoompan=z='1+0.06*on/75'");
    expect(a.at(-1)).toBe("cut.mp4");
  });

  it("loops a clip that is shorter than the line", () => {
    const a = cutawayArgs("video", "v.mp4", "vo.mp3", 4000, size);
    expect(a.slice(0, 8)).toEqual(expect.arrayContaining(["-stream_loop", "-1"]));
    expect(a).not.toContain("-loop");
  });

  it("pads each line to its shot, so captions land on the right picture", () => {
    const a = speechArgs(["a.mp3", "b.mp3"], [2340, 1870]);
    const graph = a[a.indexOf("-filter_complex") + 1];
    expect(graph).toContain("[0:a]aresample=48000,apad,atrim=0:2.340");
    expect(graph).toContain("[1:a]aresample=48000,apad,atrim=0:1.870");
    expect(graph).toContain("concat=n=2:v=0:a=1[out]");
  });
});

describe("readUgcScript", () => {
  it("reads the model's JSON and puts the hook on camera", () => {
    const r = readUgcScript(JSON.stringify({ title: "Find it fast", lines: [{ speaker: "cutaway", text: "Slow app?" }, { speaker: "cutaway", text: "See the trace." }, { speaker: "presenter", text: "Try it." }] }));
    expect(r?.title).toBe("Find it fast");
    expect(r?.lines.map((l) => l.speaker)).toEqual(["presenter", "cutaway", "presenter"]);
  });

  it("drops empty lines and refuses a reply with none", () => {
    expect(readUgcScript(JSON.stringify({ lines: [{ text: "  " }] }))).toBeNull();
    expect(readUgcScript("not json")).toBeNull();
    const r = readUgcScript(JSON.stringify({ lines: [{ text: "" }, { text: "Hello" }] }));
    expect(r?.lines).toHaveLength(1);
    expect(r?.title).toBe("Hello");
  });
});

describe("portraitPrompt", () => {
  it("asks for a face lip-sync can use", () => {
    const p = portraitPrompt("a man with a beard ");
    expect(p).toContain("a man with a beard.");
    expect(p).toMatch(/mouth closed/);
    expect(p).toMatch(/No text, no logos/);
  });
});
