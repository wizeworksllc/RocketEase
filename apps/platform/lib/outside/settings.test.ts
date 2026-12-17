import { describe, expect, it } from "vitest";
import { horizonStart, listSince, readOutsideSettings } from "./settings";

const created = new Date("2026-12-01T00:00:00Z");
const now = new Date("2026-12-16T00:00:00Z");

describe("outside posts settings", () => {
  it("is on, with 90 days, when nothing was chosen", () => {
    expect(readOutsideSettings({})).toEqual({ enabled: true, horizon: "90d", since: null });
    expect(readOutsideSettings({ outsidePosts: { enabled: false, horizon: "bogus" } })).toEqual({ enabled: false, horizon: "90d", since: null });
  });

  it("counts the horizon back from when the switch went on, else from the connection", () => {
    expect(horizonStart({ enabled: true, horizon: "90d", since: null }, created).toISOString()).toBe("2026-09-02T00:00:00.000Z");
    expect(horizonStart({ enabled: true, horizon: "today", since: "2026-12-10T00:00:00Z" }, created).toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });

  it("reads the whole horizon first, then only the last 30 days inside it", () => {
    const s = readOutsideSettings({});
    expect(listSince(s, created, null, now).toISOString()).toBe("2026-09-02T00:00:00.000Z");
    expect(listSince(s, created, now, now).toISOString()).toBe("2026-11-16T00:00:00.000Z");
    const today = { enabled: true, horizon: "today" as const, since: "2026-12-10T00:00:00Z" };
    expect(listSince(today, created, now, now).toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });
});
