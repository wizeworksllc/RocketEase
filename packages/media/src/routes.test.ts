import { describe, expect, it } from "vitest";
import { MODELS, modelByKey } from "./catalog";
import { isRetired } from "./io";
import { ROUTES } from "./routes";
import { JOB_KINDS } from "./types";

describe("ROUTES", () => {
  it("names only models that exist and declare that job", () => {
    for (const job of JOB_KINDS) {
      for (const key of ROUTES[job]) {
        const m = modelByKey(key);
        expect(m, `${job} routes to unknown model ${key}`).not.toBeNull();
        expect(m!.jobs, `${key} is routed for ${job} but does not declare it`).toContain(job);
      }
    }
  });

  it("lists each model once per job", () => {
    for (const job of JOB_KINDS) expect(new Set(ROUTES[job]).size).toBe(ROUTES[job].length);
  });

  it("routes every live model for every job it declares — a declared job nobody can reach is a dead row", () => {
    for (const m of MODELS.filter((x) => !isRetired(x))) {
      for (const job of m.jobs) expect(ROUTES[job], `${m.key} declares ${job} but is not routed for it`).toContain(m.key);
    }
  });

  it("never leaves a job served ONLY by a model with an end date", () => {
    for (const job of JOB_KINDS) {
      const live = ROUTES[job].map((k) => modelByKey(k)!).filter((m) => m.adapter !== "mock" && !isRetired(m));
      if (live.length === 0) continue;
      expect(live.some((m) => !m.retiredAt), `${job} has only models that are already scheduled to retire`).toBe(true);
    }
  });
});
