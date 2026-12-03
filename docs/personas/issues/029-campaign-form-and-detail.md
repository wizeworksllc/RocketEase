# 029 — Creating a campaign needed ISO dates, and its page showed raw dates and ids

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act 5
**Surface:** Platform › /campaigns, /campaigns/[campaignId]
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

The form used tiny inputs, datetime fields and five UTM boxes up front. The detail page said "(61 days left)" before the start, printed the compare period as ISO text, showed the campaign id, used a browser confirm to archive, and listed posts with a dash for status.

## What should have happened

First day / Last day date pickers, tracking folded away, readable periods, status as icon + label, a phone layout.

## How to reproduce

Create "January Intro Offer" for Jan 1–31 and attach two posts; open it at 1440 and 390.

## Why it matters

A studio owner plans one offer a month; the form should take one minute.

## Where it lives

components/campaigns/{campaign-form,detail-screen,content-tab,overview-tab,performance-tab,period-bar}.tsx; components/campaigns-screen.tsx; lib/campaigns/format.ts

## The fix

Date inputs mapped to 00:00 and 23:59; a closed "Link tracking (optional)" section; "starts in N days"; periodLabel for compare; ConfirmDialog; PostStatusChip and MissingValue; cards below md.

## Confirmed by

> January Intro Offer (Jan 1–31 2027, $300) shows both posts and its dates on desktop and 390px.

## Rating effect

—
