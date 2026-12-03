# 021 — Home cards used six different link words and left short cards half empty; analytics left one card alone

**Status:** fixed
**Severity:** minor
**Found by:** P03 · Pine & Pixel Studio · act 5–6
**Surface:** Platform › Home, Analytics, post detail, account select
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

Card links read Manage / View calendar / Open / See all / Analytics / Campaigns. One-row cards (accounts, calendar) ended in blank space. Top posts said "No posts yet" with a post scheduled. Analytics on a phone left ROAS alone in a half row; Top posts put its empty line at the top of a tall card. Post formats showed as code words ("text").

## What should have happened

One verb pattern, a useful next action at the card's foot, honest empty copy, no orphan cards, "Text".

## How to reproduce

Open Home with one account and one scheduled post; open Analytics at 390px.

## Why it matters

The user asked for consistency across buttons and text.

## Where it lives

home/page.tsx, home/cards.tsx, analytics/scorecard.tsx, analytics/panels.tsx, lib/format-word.ts (new)

## The fix

Manage accounts / View calendar / View inbox / View all / View analytics; "+ Connect another account", "+ Schedule another post"; "No published posts yet"; last odd KPI spans the row; centred empty Top posts; formatWord() in 4 places.

## Confirmed by

> Typecheck clean; Home re-opened as Jordan with the new labels.

## Rating effect

Home Design 8 → 9
