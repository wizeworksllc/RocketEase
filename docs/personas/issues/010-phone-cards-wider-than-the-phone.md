# 010 — On a phone, Home and Inbox cards were 981px wide, so text, links and empty states fell off the screen

**Status:** fixed
**Severity:** major
**Found by:** P02 · Herrera Mobile Detailing · act 6
**Surface:** Platform › Home, Inbox, Campaigns, Brand, Settings (390px)
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P02 re-run, 2026-12-02
**Blocked on:** —

## What happened

Home at 390px: every card measured 981px. Rows were cut at the right edge, "View calendar"/"See all" were off screen, and Recommendations and Campaigns looked like empty white boxes because their centred messages sat at x≈490. The Inbox list had the same overflow. The six checklist steps were tall picture cards (Home was 5,920px tall). Campaigns showed a 9-column table with its empty sentence clipped mid-word. Brand and Settings put 11 and 15 tabs in a sideways strip with the open one off screen.

## What should have happened

Everything fits 390px; the open section is always visible; an empty list says what to do.

## How to reproduce

Open Home, Inbox, Campaigns or Brand › Link in bio at 390px wide.

## Why it matters

Tomás only has a phone. A card that looks empty is a feature he never finds.

## Where it lives

`components/overview-card.tsx`, `home/page.tsx`, `home/checklist.tsx`, `components/inbox-screen.tsx`, `inbox/stats.tsx`, `inbox/queue.tsx`, `components/campaigns-screen.tsx`, new `components/shared/section-nav.tsx`.

## The fix

Root cause: a one-column grid with no template sizes to its widest nowrap child. Grids now say `grid-cols-1`; cards carry `min-w-0`. Steps are one row each below `sm`. Inbox stats are 2×2 on a phone with the sparkline from `sm` up. Campaigns with no rows shows a real empty state with one button (the header button hides then, so there is one CTA). Brand and Settings share `SectionNav`: a "Section" select on a phone, the side list from `md`. Home rows and Inbox tabs gained height.

## Confirmed by

> Re-ran P02 act 6 at 390px: Home cards 300px, audit clean, page 4,438px; Inbox list inside the screen; Campaigns "No campaigns yet" + "Create the first campaign"; Link in bio shows the Section select.

## Rating effect

Home (390) — Design 4 → 8, Ease 4 → 8
