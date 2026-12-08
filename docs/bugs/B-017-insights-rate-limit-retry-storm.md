# B-017 — A Facebook Page Insights rate limit turned the worker into a retry storm

- **Severity:** P2 — no wrong numbers reached a customer, but the worker slowed for everyone
  (p95 38 s, `provider_connection` lookups 10.5 s p95) and Meta kept the Page limited longer.
- **Found:** 2026-12-08, from production traces: `insights.ingest` failing with
  "Page Insights is temporarily rate limited. Please try again later." from 13:00 UTC on,
  and `metric_fact` upserts at 213 per half hour against a normal 15.5.
- **Status:** fixed.

## Cause

Four things, each harmless alone:

1. **Nothing waited.** A rate limit was thrown like any error, so pg-boss retried it three
   times (60 s, 120 s, 240 s), and the 15-minute schedule queued a fresh pull on top.
2. **The limit was not always called a limit.** `mapGraphError` knew codes 4/17/32/613 and
   none of Meta's Business Use Case codes (80000–80014), so an over-limit Page could arrive
   as `validation`. The log line kept only the message, so the exact code is not known.
3. **Post calls swallowed it.** `postFacts` caught every error, so once the Page was limited
   the pull went on asking every recent post anyway.
4. **Every run rewrote every fact.** The upsert ran `do update` for unchanged values too,
   so each pull wrote its whole window back.

## Fix

- `mapGraphError` treats Business Use Case codes, and Meta's own words "rate limit", as
  `rate_limit` (`packages/providers/src/meta/graph.ts`).
- A rate limit ends the pull at once; other per-post failures are still skipped
  (`unlessRateLimited` in `meta/insights.ts`).
- `sync_cursor.retry_at` parks the channel: 5, 10, 20, 40 minutes … up to 6 hours, or the
  network's own Retry-After when longer (`lib/analytics/backoff.ts`). The handler records it
  and returns instead of throwing, the handler skips a parked channel, and the schedule does
  not queue one. "Refresh now" says which channels are waiting.
- The upsert has `setWhere … is distinct from`, compared at the column's precision, so an
  unchanged fact is not written. "Facts as of" on a post now reads the last successful
  check (`sync_cursor.last_success_at`) instead of the newest fact row.

## Lesson

A network's "slow down" is an instruction, not an error: the job that hears it must stop
and remember when to come back. A retrying queue on top of a polling schedule doubles the
load exactly when the network asked for less.
