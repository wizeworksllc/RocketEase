# B-018 — Post totals counted the same running total once for every day it was pulled

- **Severity:** P1 — wrong numbers in customer reports: a post's reach, impressions,
  engagement and clicks grew with every day RocketEase re-pulled it.
- **Found:** 2026-12-08, in the code review of the insights rate-limit fix (B-017).
- **Status:** fixed.

## What happened

Most networks give a post's numbers as a running total (Meta, LinkedIn, TikTok, X,
Bluesky, Threads, YouTube's window totals). The adapters store that total on the day it
was fetched, so a post pulled on three days has three rows: 1,000 · 1,040 · 1,060.
Every reader summed them, so the post showed 3,100 instead of 1,060.

Pinterest is different: pin analytics are one value per day, so its rows must be summed.

Affected: the post page ("Performance"), report totals and top posts when a campaign is
selected, the Campaigns list engagement, the campaign Content tab, and the
recommendation engine's post rows.

## Fix

- `POST_FACT_SHAPE` (`packages/providers/src/post-fact-shape.ts`) says, per network,
  whether a post fact is a `snapshot` (count only the newest) or `daily` (sum the days).
- `countedFact(alias, range?)` (`apps/platform/lib/analytics/post-totals.ts`) is the one
  SQL rule every reader adds: channel facts and daily post facts always count; a snapshot
  post fact counts only when it is the newest for that post and metric (inside the report
  period, if there is one — so a period total is the post's value as of the period's end).
- Checked on Postgres (PGlite) with known rows: a Facebook post of 100 · 150 · 200 totals
  200, a pin of 10 · 20 · 30 totals 60, channel rows are unchanged.

## Not fixed here

- `checkReconciliation` (`lib/analytics/quality.ts`) compares post rows with the channel's
  DAILY total for the same day. For a snapshot network that compares a running total with
  one day, so it can warn when nothing is wrong.
- YouTube stores per-video totals for the pull window (about the last 3 days), not the
  lifetime, so its "newest" is recent views only.
- `seriesByNetwork` with a campaign selected charts each day's snapshot as that day's value.

## Lesson

A fact table needs to say what a row MEANS, not only what it measures. "Reach on day D"
was two different things — that day's reach, or everything up to D — and every query
treated both as the first.
