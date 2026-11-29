import { afterAll, describe, expect, it } from "vitest";
import { trace, type SpanOptions, type Tracer, type TracerProvider } from "@opentelemetry/api";
import { keepQueriesOutOfNextSpans, withoutQuery } from "./trace-paths";

type Seen = { tracer: string; name: string; options?: SpanOptions };
const seen: Seen[] = [];
const span = { end() {} };

function recorder(tracerName: string): Tracer {
  return {
    startSpan: (name, options) => (seen.push({ tracer: tracerName, name, options }), span) as never,
    startActiveSpan: ((name: string, ...rest: unknown[]) => {
      const fn = rest.at(-1) as (s: unknown) => unknown;
      seen.push({ tracer: tracerName, name, options: typeof rest[0] === "function" ? undefined : (rest[0] as SpanOptions) });
      return fn(span);
    }) as Tracer["startActiveSpan"],
  };
}
const provider: TracerProvider = { getTracer: (name) => recorder(name) };

afterAll(() => trace.disable());

describe("Next spans keep the path only", () => {
  it("drops the query from a span name", () => {
    expect(withoutQuery("GET /api/webhooks/youtube?hub.verify_token=abc&hub.challenge=1")).toBe("GET /api/webhooks/youtube");
    expect(withoutQuery("fetch GET https://graph.facebook.com/v21.0/me?appsecret_proof=x")).toBe("fetch GET https://graph.facebook.com/v21.0/me");
    expect(withoutQuery("GET /app/w1/home")).toBe("GET /app/w1/home");
  });

  it("cleans Next's spans, and only Next's", () => {
    trace.setGlobalTracerProvider(provider);
    expect(keepQueriesOutOfNextSpans()).toBe(true);
    const next = trace.getTracer("next.js");
    next.startActiveSpan("GET /x?hub.verify_token=s", { attributes: { "next.span_name": "GET /x?hub.verify_token=s", "http.target": "/x?hub.verify_token=s", "http.method": "GET" } }, () => undefined);
    next.startSpan("fetch GET https://g.test/a?appsecret_proof=p", { attributes: { "http.url": "https://g.test/a?appsecret_proof=p" } });
    next.startActiveSpan("render", () => undefined);
    trace.getTracer("rocketease").startSpan("job ?keep", { attributes: { "http.url": "https://k.test/?a=1" } });
    expect(seen).toEqual([
      { tracer: "next.js", name: "GET /x", options: { attributes: { "next.span_name": "GET /x", "http.target": "/x", "http.method": "GET" } } },
      { tracer: "next.js", name: "fetch GET https://g.test/a", options: { attributes: { "http.url": "https://g.test/a" } } },
      { tracer: "next.js", name: "render", options: undefined },
      { tracer: "rocketease", name: "job ?keep", options: { attributes: { "http.url": "https://k.test/?a=1" } } },
    ]);
  });
});
