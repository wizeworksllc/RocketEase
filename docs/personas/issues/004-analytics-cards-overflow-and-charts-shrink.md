# 004 — Analytics had empty bands, text running out of cards, and 5px chart labels

**Status:** fixed
**Severity:** major
**Found by:** P01 · Nia's Bakehouse · act 8
**Surface:** Platform › Analytics
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P01 re-run, 2026-12-02
**Blocked on:** —

## What happened

Seven KPI cards in one row; Conversions/Spend/ROAS each printed a 50-word sentence, so all seven grew to 238px with 113px of white. The trend chart scaled a 640px drawing into ~370px, so axis text was about 5px and the chart sat in the top half of its card. Top posts columns "ReachEngagement" ran out of the card. The donut left a blank half. Series were named "mock". Funnel bars squeezed their own labels. "View all posts" went to Media.

## What should have happened

Equal, compact cards; a missing number says why in a few words with the fix one click away; charts fill their card with readable labels; tables stay inside.

## How to reproduce

Open Analytics with one connected channel and no tracking source, at 1440px and 390px. Every time.

## Why it matters

Insights are why an owner comes back. The page looked broken (the user's own screenshot).

## Where it lives

`components/analytics/scorecard.tsx`, `panels.tsx`, `charts.tsx`, `filters.tsx`, `components/analytics-screen.tsx`.

## The fix

New `why.ts` + `why-line.tsx`: a short reason ("Needs a tracking source") and a link ("Set up tracking →"); the full sentence from `lib/tracking/availability.ts` sits behind "i". Charts measure their box (`use-size.ts`) and draw in real pixels at 11px; `fill` grows them to the free height; axis tops round to 1/2/2.5/5×10ⁿ. Bars and donut moved to `bars.tsx`; funnel and attribution to `conversion-panels.tsx`. Legend uses network names. Top posts is `table-fixed` with truncation and links to Posts. KPIs are 2 columns on phones. Filter controls are page size (38px). Same `Scorecards` change applied to the three campaign tabs.

## Confirmed by

> Re-ran P01 act 8 at 1440 and 390: audit clean at both; KPI cards equal with no empty band; trend chart fills its card with a 0–500 axis; Top posts reads "Meet Tomás, our ne… · 9,877 · 748" inside the card.

## Rating effect

Analytics — Design 3 → 8, Ease 5 → 8 (1440 and 390)
