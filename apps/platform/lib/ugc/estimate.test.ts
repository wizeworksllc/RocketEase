import { afterEach, describe, expect, it, vi } from "vitest";
import type { UgcVideo } from "@/db/schema/ugc";
import { estimateUgc } from "./estimate";

const line = (id: string, text: string) => ({ id, text, speaker: "presenter" }) as unknown as UgcVideo["lines"][number];
const LINES = [line("a", "WizeLens shows every request."), line("b", "Try it free today.")];

describe("estimateUgc", () => {
  afterEach(() => vi.unstubAllEnvs());
  const rates = () => vi.stubEnv("AI_MEDIA_CREDIT_RATES_JSON", JSON.stringify({ voice: 0.1, face: 5 }));

  it("charges every line when nothing is made yet", () => {
    rates();
    const e = estimateUgc(LINES, "voice", "face");
    expect(e.toMake).toBe(2);
    expect(e.credits).toBeGreaterThan(0);
  });

  it("charges nothing for a redraw: every take is already made", () => {
    rates();
    const done = LINES.map((l) => ({ lineId: l.id, voice: "done" as const, camera: "done" as const }));
    expect(estimateUgc(LINES, "voice", "face", done)).toMatchObject({ credits: 0, toMake: 0 });
  });

  it("charges only the line that changed", () => {
    rates();
    const all = estimateUgc(LINES, "voice", "face").credits!;
    const one = estimateUgc(LINES, "voice", "face", [{ lineId: "a", voice: "done", camera: "done" }]);
    expect(one.toMake).toBe(1);
    expect(one.credits).toBeGreaterThan(0);
    expect(one.credits).toBeLessThan(all);
  });

  it("stays unknown, never 0, when a model has no rate", () => {
    vi.stubEnv("AI_MEDIA_CREDIT_RATES_JSON", "{}");
    expect(estimateUgc(LINES, "voice", "face").credits).toBeNull();
  });
});
