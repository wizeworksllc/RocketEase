# 030 — Recommendations, Listening and Reports spoke in system words

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act 6
**Surface:** Platform › /analytics/recommendations, /analytics/listening, /reports, /campaigns scorecard
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

"Metric version", "hits", "daily facts", "opt-in"; a coverage table took the top of Listening; tabs wrapped on a phone; a pager showed with zero results; empty tables kept their headers; the scorecard left empty columns beside 5 cards.

## What should have happened

Plain words, the rule behind an empty state, and rows that fill their width.

## How to reproduce

Open each screen in a new workspace with few posts.

## Why it matters

Insights are only easy if a person can read them without a glossary.

## Where it lives

components/recommendations/{screen,panel}.tsx; components/listening/{coverage,feed,queries}.tsx; components/reports-screen.tsx; components/reports/external-recipients-panel.tsx; components/analytics/scorecard.tsx

## The fix

Rewrote the copy; coverage is a closed details; tabs scroll; pager only with results; headers only with rows; per-count grid columns.

## Confirmed by

> All four screens re-shot at 1440 and 390 with no overflow.

## Rating effect

—
