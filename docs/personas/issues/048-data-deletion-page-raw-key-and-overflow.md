# 048 — The data deletion status page showed a raw key and overflowed on a phone

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act unscored screens
**Surface:** Platform › /data-deletion/[code] at 390 and 1440
**Filed:** 2026-12-03
**Fixed:** 2026-12-03
**Confirmed by:** P04 re-run, 2026-12-03
**Blocked on:** —

## What happened

The network read "meta" (an internal key). The 32-character confirmation code ran out of its box on a phone. Dates read 2026-12-03 instead of the app's date style.

## What should have happened

"Meta"; the code wraps inside the card; dates read Dec 3, 2026.

## How to reproduce

POST a signed Meta signed_request to /api/connect/meta/data-deletion, open the returned URL at 390px.

## Why it matters

This page is what Meta's reviewers and the person who asked for deletion see.

## Where it lives

apps/platform/app/data-deletion/[code]/page.tsx

## The fix

PROVIDER_LABEL for the name, min-w-0 break-all on the code, formatInZone in UTC for the days.

## Confirmed by

> P04 re-run 2026-12-03: "Nothing to delete · Meta", code inside the card, Dec 3, 2026; audit clean at 1440; an unknown code is a 404.

## Rating effect

/data-deletion/[code]: — → Design 9, Ease 9. Gap: the support email link is 19px tall (inline text link).
