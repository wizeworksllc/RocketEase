/*
 * Test helper: answers fetch the way Graph does. A batch read is unwrapped, so
 * a test routes on the URL the read names; the answer goes back as a batch item.
 */
import { vi } from "vitest";
import { GRAPH_HOST } from "./read";

export type GraphCall = { url: string; method: string; form: URLSearchParams; headers: Record<string, string>; batched: boolean };
export type GraphAnswer = { status?: number; body: unknown };

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

function callOf(input: string | URL, init: RequestInit | undefined): GraphCall {
  const form = new URLSearchParams(typeof init?.body === "string" ? init.body : "");
  const headers = (init?.headers ?? {}) as Record<string, string>;
  const batch = String(input) === GRAPH_HOST ? (JSON.parse(form.get("batch") ?? "[]") as { relative_url: string }[]) : null;
  const url = batch ? `${GRAPH_HOST}/${batch[0].relative_url}` : String(input);
  return { url, method: batch ? "GET" : (init?.method ?? "GET"), form, headers, batched: Boolean(batch) };
}

/** Stub global fetch with `answer`; returns every call, reads unwrapped. */
export function fakeGraph(answer: (call: GraphCall) => GraphAnswer): GraphCall[] {
  const calls: GraphCall[] = [];
  vi.stubGlobal("fetch", vi.fn(async (input: string | URL, init?: RequestInit) => {
    const call = callOf(input, init);
    calls.push(call);
    const a = answer(call);
    return call.batched ? json([{ code: a.status ?? 200, body: JSON.stringify(a.body) }]) : json(a.body, a.status ?? 200);
  }));
  return calls;
}
