# 003 — The Calendar cut off Sunday and showed only a time on each post

**Status:** fixed
**Severity:** major
**Found by:** P01 · Nia's Bakehouse · act 6
**Surface:** Platform › Calendar (week)
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P01 re-run, 2026-12-02
**Blocked on:** —

## What happened

At 1440px the week grid was wider than its box; Sunday was clipped behind a sideways scroll. Each post showed `06:00` and an icon, no title. Under each day a bare `1`. The header wrapped "+ Create post" under the filters, and controls were three heights (31, 38, 40px).

## What should have happened

All seven days visible. Each post says what it is. Counts have a unit. One row of controls, one height.

## How to reproduce

Open Calendar › Week with a post on Saturday at 1440px. Every time.

## Why it matters

Nia plans by day and by product. A time alone tells her nothing.

## Where it lives

`components/calendar/views.tsx`, `components/calendar-screen.tsx`.

## The fix

Columns are `minmax(0,1fr)` with `min-w-176`. Week chips show time + status on line one and the title on line two. Day counts read "1 post". The title row holds the primary action; filters sit on their own row, all 38px. Stats row and grid share `1fr_300px`. "Open composer" became "Continue in Create" (navigation.md vocabulary); four other visible "composer" strings now say Create or Edit.

## Confirmed by

> Re-ran P01 act 6 at 1440: Mon–Sun visible, "06:00 · Saturday crois…" on Sat 5, "1 post" under the day, audit clean.

## Rating effect

Calendar — Design 6 → 8, Ease 6 → 8 (1440)
