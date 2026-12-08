import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { POST_FACT_SHAPE } from "@rocketease/providers";
import { countedFact } from "./post-totals";

const render = (s: ReturnType<typeof countedFact>) => new PgDialect().sqlToQuery(s);

// The SQL itself was run against Postgres (PGlite) on 2026-12-08: a snapshot post counted once, a daily pin summed.
describe("countedFact", () => {
  it("sums only the networks whose post facts are daily values", () => {
    const daily = Object.entries(POST_FACT_SHAPE).filter(([, s]) => s === "daily").map(([n]) => n);
    expect(daily).toEqual(expect.arrayContaining(["pinterest"]));
    expect(daily).not.toContain("facebook");
    expect(render(countedFact("mf")).params).toEqual(daily);
  });

  it("bounds the newest snapshot by the report period when given one", () => {
    const q = render(countedFact("metric_fact", { from: "2026-12-01", to: "2026-12-07" }));
    expect(q.sql).toContain(`"metric_fact".day = (select max(newest.day)`);
    expect(q.params.slice(-2)).toEqual(["2026-12-01", "2026-12-07"]);
  });

  it("refuses an alias that is not a plain name", () => {
    expect(() => countedFact(`mf"; drop table x; --`)).toThrow();
  });
});
