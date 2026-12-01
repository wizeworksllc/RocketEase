import { describe, expect, it } from "vitest";
import type { Presenter, UgcLine } from "@/db/schema/ugc";
import { estimateSeconds, isPerformed, presenterConsent, presenterScope, scriptIssues, totalSeconds } from "./rules";
import { decideTake, type TakeJob } from "./takes";
import { performKey, voiceKey } from "./keys";

const line = (text: string, speaker: UgcLine["speaker"] = "presenter", cutawayAssetId?: string): UgcLine => ({ id: Math.random().toString(36).slice(2), speaker, text, cutawayAssetId });

const presenter = (over: Partial<Presenter> = {}): Presenter =>
  ({
    id: "p1", organizationId: "o", workspaceId: "w", label: "Maya", kind: "synthetic", portraitAssetId: "a1", direction: null,
    voiceModelKey: null, vendorVoice: null, consentPersonName: null, consentEvidenceAssetId: null, authorisedByUserId: null,
    authorisedAt: null, expiresAt: null, scope: "both", revokedAt: null, revokedReason: null, createdByUserId: "u",
    createdAt: new Date(), updatedAt: new Date(), ...over,
  }) as Presenter;

describe("script rules", () => {
  it("rounds a line's length up, never below one second", () => {
    expect(estimateSeconds("")).toBe(1);
    expect(estimateSeconds("one two three")).toBe(2);
    expect(estimateSeconds("a b c d e")).toBe(2);
  });

  it("rounds a script's length once, not once per line", () => {
    // The 2026-11-30 live run: 19 words, 6.6 s of speech.
    expect(totalSeconds(["Your app is slow, and the logs say it is fine.", "WizeLens shows the slow query in one trace."])).toBe(7);
    expect(totalSeconds([])).toBe(0);
  });

  it("performs a cutaway with nothing picked, so no line is silent", () => {
    expect(isPerformed({ speaker: "cutaway", cutawayAssetId: undefined })).toBe(true);
    expect(isPerformed({ speaker: "cutaway", cutawayAssetId: "x" })).toBe(false);
  });

  it("lists every blocker in the order a person fixes them", () => {
    expect(scriptIssues([])).toContain("Add at least one line.");
    expect(scriptIssues([line("")])).toContain("Line 1 is empty.");
    expect(scriptIssues([line("Hello there", "cutaway", "x")])).toContain("At least one line must be said on camera.");
    const long = Array.from({ length: 12 }, () => line("word ".repeat(20)));
    expect(scriptIssues(long).at(-1)).toMatch(/runs about \d+ seconds/);
    expect(scriptIssues([line("Your app is slow.")])).toEqual([]);
  });
});

describe("presenter consent", () => {
  const now = new Date("2026-12-01T00:00:00Z");

  it("lets a synthetic presenter present anywhere", () => {
    expect(presenterConsent(presenter(), "paid", now).allowed).toBe(true);
    expect(presenterScope(presenter({ scope: "organic" }))).toBe("both");
  });

  it("stops a retired synthetic presenter", () => {
    const d = presenterConsent(presenter({ revokedAt: new Date("2026-11-01") }), "organic", now);
    expect(d.allowed).toBe(false);
  });

  it("refuses a likeness without a complete consent record", () => {
    expect(presenterConsent(presenter({ kind: "likeness", scope: "organic" }), "organic", now).allowed).toBe(false);
  });

  it("holds a likeness to the scope the person agreed to", () => {
    const real = presenter({ kind: "likeness", scope: "organic", consentPersonName: "B K", consentEvidenceAssetId: "ev", authorisedByUserId: "u", authorisedAt: new Date("2026-10-01"), expiresAt: new Date("2027-06-01") });
    expect(presenterConsent(real, "organic", now).allowed).toBe(true);
    expect(presenterConsent(real, "paid", now).allowed).toBe(false);
    expect(presenterConsent(real, "organic", new Date("2027-07-01")).allowed).toBe(false);
    expect(presenterScope(real)).toBe("organic");
  });
});

describe("take keys", () => {
  const v = { modelKey: "fal-eleven-v4", vendorVoice: "Rachel" };

  it("gives the same words and voice the same key, and anything else a new one", () => {
    expect(voiceKey("u1", " Hi there ", v)).toBe(voiceKey("u1", "Hi there", v));
    expect(voiceKey("u1", "Hi there", v)).not.toBe(voiceKey("u1", "Hi there!", v));
    expect(voiceKey("u1", "Hi", v)).not.toBe(voiceKey("u1", "Hi", { ...v, vendorVoice: "Aria" }));
    expect(voiceKey("u1", "Hi", v)).not.toBe(voiceKey("u2", "Hi", v));
  });

  it("re-performs only when the voice take or the face changes", () => {
    const p = { id: "p1", portraitAssetId: "a1", direction: null };
    expect(performKey("u1", "vo1", p)).toBe(performKey("u1", "vo1", p));
    expect(performKey("u1", "vo2", p)).not.toBe(performKey("u1", "vo1", p));
    expect(performKey("u1", "vo1", { ...p, direction: "smile" })).not.toBe(performKey("u1", "vo1", p));
  });
});

describe("decideTake", () => {
  const base = "ugc_vo_0123456789abcdef0123456789abcdef";
  const job = (key: string, state: TakeJob["state"], over: Partial<TakeJob> = {}): TakeJob => ({ idempotencyKey: key, state, assetIds: [], errorNote: null, finishedAt: null, ...over });
  const pressed = new Date("2026-11-30T12:00:00Z");

  it("starts a take nobody has made", () => {
    expect(decideTake(base, [], pressed)).toEqual({ kind: "start", key: base });
  });

  it("waits for a take in flight and reuses a finished one", () => {
    expect(decideTake(base, [job(base, "running")], pressed)).toEqual({ kind: "wait" });
    expect(decideTake(base, [job(base, "succeeded", { assetIds: ["as1"] })], pressed)).toEqual({ kind: "done", assetId: "as1" });
  });

  it("retries a failure from before the press under a new key", () => {
    const old = job(base, "failed", { finishedAt: new Date("2026-11-30T11:00:00Z"), errorNote: "timeout" });
    expect(decideTake(base, [old], pressed)).toEqual({ kind: "start", key: `${base}_1` });
    const second = job(`${base}_1`, "failed", { finishedAt: new Date("2026-11-30T11:30:00Z") });
    expect(decideTake(base, [old, second], pressed)).toEqual({ kind: "start", key: `${base}_2` });
  });

  it("stops on a failure after the press, in the model's words", () => {
    const now = job(base, "failed", { finishedAt: new Date("2026-11-30T12:05:00Z"), errorNote: "Face not found" });
    expect(decideTake(base, [now], pressed)).toEqual({ kind: "failed", reason: "Face not found" });
  });

  it("makes a take again when its file was deleted from the library", () => {
    // loadTakeJobs drops deleted files from assetIds and says why.
    const gone = job(base, "succeeded", { finishedAt: new Date("2026-11-30T10:00:00Z"), errorNote: "Its file was deleted from the library." });
    expect(decideTake(base, [gone], pressed)).toEqual({ kind: "start", key: `${base}_1` });
  });

  it("ignores another take's jobs", () => {
    expect(decideTake(base, [job("ugc_vo_ffffffffffffffffffffffffffffffff", "succeeded", { assetIds: ["x"] })], pressed)).toEqual({ kind: "start", key: base });
  });
});
