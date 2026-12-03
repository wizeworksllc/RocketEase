# 037 — Media on a phone showed the collections first and let names run off the card

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act consistency sweep
**Surface:** Platform › /content at 390px
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

The collections and smart-collections rail filled a whole screen before the first file. Recent uploads and Saved templates text ran past the right edge of their cards.

## What should have happened

Files first; every card holds its text.

## How to reproduce

Open Media at 390px.

## Why it matters

On a phone the job is finding a file, not reading the filter list.

## Where it lives

components/library/rail.tsx; components/library-screen.tsx

## The fix

The rail moves below the grid under md; the bottom row's cards get min-w-0 so truncate works.

## Confirmed by

> Re-shot at 390: grid first, names truncated inside their cards.

## Rating effect

—
