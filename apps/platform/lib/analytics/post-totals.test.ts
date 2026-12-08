import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it } from "vitest";
import { POST_FACT_SHAPE } from "@rocketease/providers";
import { countedFact, dailyValue, isRunningTotal } from "./post-totals";

const render = (s: ReturnType<typeof countedFact>) => new PgDialect().sqlToQuery(s);
const daily = Object.entries(POST_FACT_SHAPE).filter(([, s]) => s === "daily").map(([n]) => n);

// The SQL itself was run against Postgres (PGlite) on 2026-12-08 with known rows; see docs/bugs/B-018.
describe("post totals", () => {
  it("treat only organic post facts on snapshot networks as running totals", () => {
    expect(daily).toEqual(expect.arrayContaining(["pinterest"]));
    expect(daily).not.toContain("facebook");
    const q = render(isRunningTotal("mf"));
    expect(q.sql).toContain(`"mf".entity = 'post' and "mf".scope = 'organic'`);
    expect(q.params).toEqual(daily);
  });

  it("bound the newest running total by the report period when given one", () => {
    const q = render(countedFact("metric_fact", { from: "2026-12-01", to: "2026-12-07" }));
    expect(q.sql).toContain(`"metric_fact".day = (select max(newest.day)`);
    expect(q.params.slice(-2)).toEqual(["2026-12-01", "2026-12-07"]);
  });

  it("turn a running total into one day's amount by subtracting the post's previous one", () => {
    expect(render(dailyValue("metric_fact")).sql).toContain(`"metric_fact".value - coalesce((select prev.value from metric_fact prev`);
  });

  it("refuse an alias that is not a plain name", () => {
    expect(() => countedFact(`mf"; drop table x; --`)).toThrow();
    expect(() => dailyValue("a b")).toThrow();
  });
});
