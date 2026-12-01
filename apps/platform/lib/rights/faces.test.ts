import { describe, expect, it } from "vitest";
import { mergeRights } from "@/lib/media/rights-merge";
import { rightsProblemsForPromotion, rightsProblemsForPublish } from "./rules";
import type { FaceRelease, RightsAsset } from "./types";

const d = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const NOW = d("2027-01-10");
const dana = (over: Partial<FaceRelease> = {}): FaceRelease => ({ id: "p1", person: "Dana Ortiz", scope: "both", expiresAt: d("2027-02-01"), revokedAt: null, ...over });
const video = (faces: FaceRelease[], id = "v1"): RightsAsset => ({ id, fileName: `${id}.mp4`, rightsScope: "both", rightsExpiresAt: null, faces });

describe("a real face's release gates every new post", () => {
  it("lets a post go out before the release ends", () => {
    expect(rightsProblemsForPublish({}, [video([dana()])], [], d("2027-01-15"), NOW)).toEqual([]);
  });

  it("blocks a post scheduled after the release ends, and says posted videos stay up", () => {
    const [p] = rightsProblemsForPublish({}, [video([dana()])], [], d("2027-02-10"), NOW);
    expect(p).toMatchObject({ severity: "error", code: "rights_expired" });
    expect(p.message).toContain("The signed release for Dana Ortiz");
    expect(p.message).toContain("Videos already posted stay up");
  });

  it("blocks every new post once the person withdraws", () => {
    const [p] = rightsProblemsForPublish({}, [video([dana({ revokedAt: d("2027-01-05") })])], [], null, NOW);
    expect(p.code).toBe("rights_revoked");
  });

  it("keeps a posts-only release out of paid promotion", () => {
    const [p] = rightsProblemsForPromotion({ startAt: d("2027-01-12"), endAt: d("2027-01-20") }, [video([dana({ scope: "organic" })])], []);
    expect(p.code).toBe("rights_scope");
  });

  it("reports one person once, however many files they are in", () => {
    const late = d("2027-03-01");
    expect(rightsProblemsForPublish({}, [video([dana()], "a"), video([dana()], "b")], [], late, NOW)).toHaveLength(1);
  });

  it("carries every face through a cut made of several files", () => {
    const base = { rightsScope: "both" as const, rightsExpiresAt: null, licenseSource: "owned" as const, platformClearance: {} };
    expect(mergeRights([{ ...base, presenterIds: ["p1"] }, { ...base }, { ...base, presenterIds: ["p1", "p2"] }]).presenterIds).toEqual(["p1", "p2"]);
  });
});
