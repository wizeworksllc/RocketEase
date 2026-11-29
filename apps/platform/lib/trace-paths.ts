/*
 * Next.js names its spans after the raw URL ("GET /api/webhooks/x?hub.verify_token=…",
 * "fetch GET https://…?appsecret_proof=…") and copies it into http.target,
 * http.url and next.span_name, which WizeLens stores as they are. A query can carry a secret the
 * sender chose, so the spans of Next's own tracer keep the path only.
 */
import { trace, type Attributes, type ProxyTracerProvider, type SpanOptions, type Tracer, type TracerProvider } from "@opentelemetry/api";

const URL_KEYS = ["http.target", "http.url", "next.span_name"];

/** "GET /a?b=c" → "GET /a". */
export const withoutQuery = (s: string) => s.replace(/\?\S*/, "");

function cleanOptions(options: SpanOptions | undefined): SpanOptions | undefined {
  const attrs = options?.attributes;
  if (!attrs || !URL_KEYS.some((k) => typeof attrs[k] === "string")) return options;
  const out: Attributes = { ...attrs };
  for (const k of URL_KEYS) if (typeof out[k] === "string") out[k] = withoutQuery(out[k] as string);
  return { ...options, attributes: out };
}

/** startActiveSpan(name, fn) | (name, options, fn) | (name, options, context, fn). */
function wrapTracer(tracer: Tracer): Tracer {
  return {
    startSpan: (name, options, context) => tracer.startSpan(withoutQuery(name), cleanOptions(options), context),
    startActiveSpan: ((name: string, ...rest: unknown[]) => {
      if (typeof rest[0] !== "function") rest[0] = cleanOptions(rest[0] as SpanOptions);
      return (tracer.startActiveSpan as (...a: unknown[]) => unknown)(withoutQuery(name), ...rest);
    }) as Tracer["startActiveSpan"],
  };
}

function wrapProvider(inner: TracerProvider): TracerProvider {
  return { getTracer: (name, version, options) => (name === "next.js" ? wrapTracer(inner.getTracer(name, version, options)) : inner.getTracer(name, version, options)) };
}

/** Call once, after the tracer provider is registered. The global is a proxy; its methods, not its class, are checked. */
export function keepQueriesOutOfNextSpans(): boolean {
  const proxy = trace.getTracerProvider() as Partial<ProxyTracerProvider>;
  if (typeof proxy.setDelegate !== "function" || typeof proxy.getDelegate !== "function") return false;
  proxy.setDelegate(wrapProvider(proxy.getDelegate()));
  return true;
}
