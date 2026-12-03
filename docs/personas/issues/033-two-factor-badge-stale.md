# 033 — Two-factor said "Off" beside the new backup codes

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act 8
**Surface:** Platform › /settings/security
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

After the code was verified, the badge kept saying Off until a reload.

## What should have happened

Say On as soon as it is on.

## How to reproduce

Turn on two-factor and verify the code.

## Why it matters

A security setting that seems not to stick gets turned on twice or distrusted.

## Where it lives

components/security/two-factor.tsx

## The fix

router.refresh() after a successful verify.

## Confirmed by

> Badge read On with the codes; the next sign-in asked for a code; turning it off showed the toast and Off.

## Rating effect

—
