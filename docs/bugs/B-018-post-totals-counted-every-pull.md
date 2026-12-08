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

## Follow-up (same day)

- **Paid boosted-post rows are daily.** The ads API reports one value per day
  (`time_increment=1`), so `countedFact` sums every paid row; only ORGANIC post facts on a
  snapshot network are running totals. The first version of the fix treated paid post rows
  as snapshots and would have kept only their last day.
- **Channel mix** (`channelMix`) now counts a running total once too.
- **Day-by-day charts** (`seriesByNetwork`) chart each running total as that day's AMOUNT:
  the value minus the post's previous one (`dailyValue`). Checked on PGlite: 100 · 150 · 200
  charts as 100 · 50 · 50.
- **The reconciliation check** compares only one-day organic post values with the channel's
  one-day organic total; running totals span many days and are left out.
- **YouTube per-video totals cover the video's whole life.** The request starts the day
  before the oldest video was published (`postsPublishedFrom`); YouTube's reference says a
  report returns totals for its date range, and documents no other way to ask for a lifetime.
- **The paid import skips unchanged rows**, the same fix as B-017's organic one.

## Lesson

A fact table needs to say what a row MEANS, not only what it measures. "Reach on day D"
was two different things — that day's reach, or everything up to D — and every query
treated both as the first.
