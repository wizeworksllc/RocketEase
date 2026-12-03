# 019 — Signing in from a shared approval link dropped the request; next= accepted other sites

**Status:** fixed
**Severity:** major
**Found by:** P03 · Pine & Pixel Studio · act standing
**Surface:** Platform › Middleware, Log in, Sign up
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

Signed out, /approvals?request=<id> redirected to /login?next=/app/…/approvals — the ?request= part was lost. Both auth forms called router.replace(next) on any value, so /login?next=https://other.site sent a signed-in user off-site.

## What should have happened

Return to the exact link; only same-site paths.

## How to reproduce

Open an approval link in a private window; sign in.

## Why it matters

Reviewers arrive from emails; an open redirect is a phishing tool.

## Where it lives

middleware.ts; lib/safe-next.ts (new) + test; components/auth/login-form.tsx, signup-form.tsx

## The fix

next keeps pathname + search; safeNext() refuses //, /\ and absolute URLs.

## Confirmed by

> Signed out → sign in → landed on /app/…/approvals?request=9b39…; safeNext tests 2/2.

## Rating effect

Log in Ease 8 → 9
