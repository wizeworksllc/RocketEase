# 032 — "Forgot password?" sent a signed-out person back to the sign-in page

**Status:** fixed
**Severity:** blocker
**Found by:** P04 · Lumen Yoga Studio · act 8
**Surface:** Platform › /login → /reset-password
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

The link pointed at /reset-password. No such page existed and middleware did not allow it signed out, so the click landed on /login?next=/reset-password. Nobody could reset a password.

## What should have happened

Ask for the address, email a link, set a new password, sign in.

## How to reproduce

Sign out; click Forgot password?

## Why it matters

A locked-out customer has no other way back in.

## Where it lives

app/(auth)/reset-password/page.tsx (new); components/auth/reset-form.tsx (new); middleware.ts (PUBLIC); components/auth/login-form.tsx (success toast)

## The fix

Two-step page on Better Auth's requestPasswordReset / resetPassword: the same answer whether or not the account exists, a confirm field, an expired-link message, and a toast on the sign-in page.

## Confirmed by

> Hana asked for a link, opened it from Mailpit, set a new password and signed in; the same link a second time showed the expired message.

## Rating effect

—
