import { describe, expect, it } from "vitest";
import { buildCues } from "@/lib/media/captions/cues";
import { align, scriptWords } from "./caption-words";

const w = (text: string, startMs: number, endMs: number) => ({ text, startMs, endMs });

describe("scriptWords", () => {
  const spans = [
    { id: "a", text: "Your app is slow, and the logs say everything is fine.", startMs: 0, endMs: 3000 },
    { id: "b", text: "WizeLens shows every request.", startMs: 3000, endMs: 5000 },
  ];
  const heard = [
    w("your", 100, 300), w("app", 300, 500), w("is", 500, 600), w("slow", 600, 900), w("and", 1000, 1100), w("the", 1100, 1200),
    w("logs", 1200, 1500), w("say", 1500, 1700), w("everything", 1700, 2200), w("is", 2200, 2300), w("fine", 2300, 2700),
    w("wise", 3100, 3300), w("lens", 3300, 3600), w("shows", 3600, 3900), w("every", 3900, 4200), w("request", 4200, 4700),
  ];
  const out = scriptWords(heard, spans);

  it("spells words the way the script does", () => {
    expect(out.map((x) => x.text).join(" ")).toBe("Your app is slow, and the logs say everything is fine. WizeLens shows every request.");
  });

  it("times a word the transcriber split in two across both halves", () => {
    expect(out.find((x) => x.text === "WizeLens")).toMatchObject({ startMs: 3100, endMs: 3600 });
  });

  it("never lets a caption run across two lines", () => {
    const cues = buildCues(out);
    expect(cues.some((c) => c.words?.some((x) => x.text === "fine.") && c.words?.some((x) => x.text === "WizeLens"))).toBe(false);
  });

  it("spreads a word the transcriber missed between its neighbours", () => {
    const missing = scriptWords([w("try", 100, 400), w("free", 900, 1200)], [{ id: "c", text: "Try WizeLens free.", startMs: 0, endMs: 1500 }]);
    expect(missing[1]).toMatchObject({ text: "WizeLens", startMs: 400, endMs: 900 });
  });

  it("still captions a line nobody heard, across its own span", () => {
    const silent = scriptWords([], [{ id: "d", text: "Hello there", startMs: 1000, endMs: 2000 }]);
    expect(silent.map((x) => [x.startMs, x.endMs])).toEqual([[1000, 1500], [1500, 2000]]);
  });
});

describe("align", () => {
  it("matches words ignoring case and punctuation", () => {
    expect(align(["Slow,", "app."], ["slow", "app"])).toEqual([0, 1]);
  });
});
