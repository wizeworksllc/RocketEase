# 040 — On a phone, Campaigns, Audit log, Notifications settings and Calendar ran past the screen

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act full-screen sweep
**Surface:** Platform › /campaigns, /settings/audit, /settings/notifications, /calendar, /accounts at 390px
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

Campaigns: a 9-column table made the whole page 680px wide, so the phone scrolled sideways. Audit log: five columns crushed to one word per line, with Target and Detail cut off. Notifications settings: two 96px switch columns and an icon left the descriptions one word wide. Calendar: Create post and Unscheduled drafts ran off the right edge. Connected accounts: the tabs were cut at "Ad…".

## What should have happened

Every screen fits 390px with no sideways page scroll, and every word is readable.

## How to reproduce

Open each screen at 390px.

## Why it matters

A small-business owner checks these on a phone; a page that slides sideways looks broken.

## Where it lives

components/campaigns-screen.tsx; components/settings/audit-log.tsx + audit/{filters,rows}.tsx (new); components/settings/notification-settings.tsx; components/calendar-screen.tsx; components/accounts/{toolbar,list,rail}.tsx

## The fix

Campaigns and Audit log show a two-line list under md and the table from md up (the audit file was also split to meet the 50-line rule). Notifications narrows the switch columns and drops the icon under sm. Calendar's grid is grid-cols-1 so its cards can shrink. Accounts tabs use short labels (All, Social, Ads, Analytics) on phones.

## Confirmed by

> Re-swept all five at 390 and 1440.

## Rating effect

—
