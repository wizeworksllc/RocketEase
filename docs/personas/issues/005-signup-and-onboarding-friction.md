# 005 — Sign-up sent the Terms link to the login page and onboarding asked questions Nia could not answer

**Status:** fixed
**Severity:** major
**Found by:** P01 · Nia's Bakehouse · act 1
**Surface:** Platform › Sign up, Onboarding
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P01 re-run, 2026-12-02
**Blocked on:** —

## What happened

"Terms of Service" went to `/terms`, which bounced to log in and lost the form. An unticked box gave a top-of-form error. Onboarding asked a "Workspace type" she did not understand, said "Timestamps are stored in UTC", the goals step promised "We'll customize…" (nothing does), and channels in the first post were bare toggles.

## What should have happened

Legal pages open in a new tab; the agree error sits by the box; onboarding asks only what she can answer and promises nothing false.

## How to reproduce

Sign up as a new owner and walk onboarding. Every time.

## Why it matters

First door. Every customer meets it.

## Where it lives

`components/auth/signup-form.tsx`, `components/onboarding/*`, `app/onboarding/goals/goals-form.tsx`.

## The fix

Terms/Privacy → rocketease.com in a new tab; inline agree error. Workspace name follows the business name until edited; the agency choice appears only behind "We run social for clients". Guidance copy is plain; goals copy says every feature stays on. Channel pills show the network mark and name.

## Confirmed by

> Re-ran P01 act 1 from a fresh sign-up to Create: no detour, inline error shown by the box, onboarding finished.

## Rating effect

—
