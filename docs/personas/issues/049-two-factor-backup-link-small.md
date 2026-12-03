# 049 — "Use a backup code instead" was a small tap target

**Status:** fixed
**Severity:** cosmetic
**Found by:** P02 · Herrera Mobile Detailing · act unscored screens
**Surface:** Platform › /login/2fa at 390 and 1440
**Filed:** 2026-12-03
**Fixed:** 2026-12-03
**Confirmed by:** P02 re-run, 2026-12-03
**Blocked on:** —

## What happened

The switch to backup codes was 20px tall on a phone. The page also drew its own error box instead of the shared sign-in error.

## What should have happened

A 36px target; the same error component as Sign in.

## How to reproduce

Turn on two-factor in Settings › Security, sign in again on a phone.

## Why it matters

Someone who lost their phone needs this link, often in a hurry.

## Where it lives

apps/platform/components/two-factor-form.tsx

## The fix

py-2 on the link; AuthError from components/auth/shell.tsx.

## Confirmed by

> P02 re-run 2026-12-03: two-factor turned on through the screen; sign-in with an app code and with a backup code both land in the workspace; a wrong code says "That code didn't match. Try the next one."

## Rating effect

/login/2fa: — → Design 9, Ease 9.
