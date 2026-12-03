# 044 — Opening the report confirm link opted the person in

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act gap sweep (reports)
**Surface:** Platform › /r/confirm/[token] at 390 and 1440
**Filed:** 2026-12-03
**Fixed:** 2026-12-03
**Confirmed by:** P04 re-run, 2026-12-03
**Blocked on:** —

## What happened

The page confirmed the outside recipient as soon as it loaded. Mail scanners open every link in an email, so a scanner could opt a person in to reports they never asked for. A second visit to the same link said the link was invalid, although the person was confirmed.

## What should have happened

Opening the link only shows a question. Only the button "Yes, send me these reports" confirms. A second visit says "You're confirmed".

## How to reproduce

Add an outside recipient to a client-facing report, open the confirm link from Mailpit with a plain GET (fetch), then read external_recipient.status.

## Why it matters

Reports go to people outside the customer. Consent that a robot can give is not consent.

## Where it lives

apps/platform/app/r/confirm/[token]/page.tsx, apps/platform/lib/reports/verify.ts, apps/platform/components/reports/recipient-notice.tsx

## The fix

GET only looks the token up (lookupConfirmation). A server action behind the button confirms (confirmExternalRecipient) and keeps the token hash, so the next visit reads "confirmed".

## Confirmed by

> P04 re-run 2026-12-03: a fetch of the link left Priya pending; pressing the button set her verified; the page then said "You're confirmed". Clean audit at 390 and 1440.

## Rating effect

/r/confirm/[token]: — → Design 9, Ease 9.
