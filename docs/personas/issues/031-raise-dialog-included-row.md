# 031 — The raise window showed "Included in your plan 200" while billing was off

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act 7
**Surface:** Platform › Raise this month's limit dialog
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

Above "New limit this month 700" sat "Included in your plan 200", which read as a second, smaller limit.

## What should have happened

Show the plan allowance only when billing is on.

## How to reproduce

Hit the cap with billing off; open Raise my limit.

## Why it matters

Two limits in one window make a person doubt which one stops them.

## Where it lives

components/credits/raise-body.tsx

## The fix

The row renders only for mode billed.

## Confirmed by

> Hana raised by 100: dialog showed used, needed and the new limit only; audit ai.limit_raised written; the video started.

## Rating effect

—
