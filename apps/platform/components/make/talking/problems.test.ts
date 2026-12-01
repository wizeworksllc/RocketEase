import { describe, expect, it } from "vitest";
import { blocks, problemsFor, type ProblemInput } from "./problems";

const face = { id: "f", label: "Sam", kind: "synthetic" as const, stockKey: "sam", portraitUrl: null, usable: true, reason: "", note: "Ready-made", voice: null };
const base: ProblemInput = {
  lines: [{ id: "a", speaker: "presenter", text: "Your app is slow." }],
  issues: [], face, hasVoice: true, canPerform: true, estimateCredits: 100,
  credits: { used: 0, allowance: 200, cap: 600, remaining: 600 }, failed: null, statuses: [], aiReady: true,
};

describe("problemsFor", () => {
  it("has nothing to say about a ready video", () => {
    expect(problemsFor(base)).toEqual([]);
  });

  it("offers to write the script when there is none, and blocks Make", () => {
    const list = problemsFor({ ...base, lines: [] });
    expect(list[0]).toMatchObject({ title: "There is no script yet", fix: { action: "write" } });
    expect(blocks(list)).toBe(true);
  });

  it("offers a ready-made face when the chosen one's release ended", () => {
    const list = problemsFor({ ...base, face: { ...face, usable: false, reason: "The release ended on 30 June 2027." } });
    expect(list[0].body).toContain("The release ended");
    expect(list[0].fix?.action).toBe("pickStock");
  });

  it("blocks when the video costs more than is left", () => {
    const list = problemsFor({ ...base, estimateCredits: 700 });
    expect(list[0].body).toBe("This video needs about 700 credits, and 600 are left this month. A shorter script also costs less.");
    expect(list[0].fix).toEqual({ label: "Raise my limit", action: "raise" });
    expect(blocks(list)).toBe(true);
  });

  it("names the failed line, and does not block: making again is the fix", () => {
    const list = problemsFor({ ...base, failed: "x", statuses: [{ lineId: "a", voice: "done", camera: "failed" }] });
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ title: "Line 1 did not work", fix: { action: "make" } });
    expect(blocks(list)).toBe(false);
  });

  it("says plainly when no presenter model is set up", () => {
    expect(problemsFor({ ...base, canPerform: false })[0].title).toBe("Videos can't be made here yet");
  });
});
