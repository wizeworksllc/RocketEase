# 001 — Nia picked Saturday 6:00 AM and the post was scheduled for Wednesday 5:45 PM

**Status:** fixed
**Severity:** blocker
**Found by:** P01 · Nia's Bakehouse · act 6
**Surface:** Platform › Create
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P01 re-run, 2026-12-02
**Blocked on:** —

## What happened

Nia reopened her saved croissant draft, changed the text and pressed **Schedule →**. The Schedule details showed a date and time she never picked (now + 1 hour). The post was saved for `2026-12-02 17:45`, not Saturday Dec 5 06:00.

## What should have happened

A reopened draft either keeps the time she chose or asks her to pick one. It never invents a day.

## How to reproduce

1. Create a post, pick Sat Dec 5 06:00, then leave before scheduling (it saves as a draft).
2. Reopen it from Posts › Drafts.
3. Press Schedule →. Every time.

## Why it matters

A bakery drop posted on the wrong day is a lost sale and a confused customer. Silent and wrong.

## Where it lives

`apps/platform/components/composer/use-composer.ts` (`useDelivery`, `defaultWhen`).

## The fix

A saved item with no stored time opens with an empty date and time. The Schedule button is off until both are picked, and the panel says "Pick a day and a time." `defaultWhen` now rounds the whole instant to 15 minutes (it used to wrap :60 → :00 without moving the hour). A scheduled post opens as **Edit post**, says "Scheduled for Sat, Dec 5, 6:00 AM", and the button reads **Update schedule →**.

## Confirmed by

> Re-ran P01 act 6. Reopened the draft: date and time empty, Schedule off, hint shown. Reopened the croissant post, set 12/05 06:00, pressed Update schedule → post page reads "Scheduled for Dec 5, 2026, 6:00 AM"; DB `2026-12-05 06:00` LA; the old 5:45 PM publish_job is `canceled`, one job queued. Calendar shows it on Sat 5 at 06:00.

## Rating effect

Create — Ease 5 → 8 (1440)
