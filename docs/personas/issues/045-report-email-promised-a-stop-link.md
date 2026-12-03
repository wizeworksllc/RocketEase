# 045 — Report emails promised a stop link that did not exist

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act gap sweep (reports)
**Surface:** Platform › report email, new /r/stop/[token], Reports
**Filed:** 2026-12-03
**Fixed:** 2026-12-03
**Confirmed by:** P04 re-run, 2026-12-03
**Blocked on:** —

## What happened

The confirm page told outside recipients that every report email has a link to stop them. No code made that link, and there was no way to unsubscribe at all. The saved report row also said "1 recipient" when the report went to 2 people, because it did not count outside recipients.

## What should have happened

Every report email to an outside person has "Stop these emails". The link opens a page with one button; after it, nothing more is sent, the owner sees "Unsubscribed", and the change is audited. The row counts everyone the report goes to.

## How to reproduce

Run a client-facing report with an outside recipient and read the email text in Mailpit.

## Why it matters

A promise in copy is a contract. An outside person with no way out of an email list is a spam complaint and a legal risk.

## Where it lives

apps/platform/lib/reports/share.ts (stopToken), lib/reports/deliver.ts (stopLinks), lib/mail/templates/client-report.ts, lib/reports/verify.ts (stopExternalRecipient), app/r/stop/[token]/page.tsx, lib/analytics/reports.ts

## The fix

A signed stop token per outside recipient; deliver.ts adds the link to each outside mail; the stop page asks first and only the button sets unsubscribed_at and audits report.recipient_unsubscribed. The recipient count adds outside recipients when the report is client-facing.

## Confirmed by

> P04 re-run 2026-12-03: Priya's email had the link; a fetch of it changed nothing; the button showed "You're off the list"; unsubscribed_at set; Reports shows "Unsubscribed"; row reads "2 recipients". lib/reports/stop.test.ts passes.

## Rating effect

Reports row text corrected; new /r/stop page Design 9, Ease 9.
