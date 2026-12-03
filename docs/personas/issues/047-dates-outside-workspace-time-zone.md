# 047 — Some dates ignored the workspace time zone

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act Home hydration chase
**Surface:** Platform › Analytics top posts, Campaign overview and performance, Team invitations, Listening ad library
**Filed:** 2026-12-03
**Fixed:** 2026-12-03
**Confirmed by:** P04 re-run, 2026-12-03
**Blocked on:** —

## What happened

These client components formatted dates with the browser's time zone. The server renders in another zone, so the text can differ between server and browser (a React hydration error), and a post near midnight shows on the wrong day. The ad library showed a repository date like 2026-11-03 as Nov 2 west of UTC.

## What should have happened

Every date reads in the workspace time zone (formatInZone); a repository calendar day reads in UTC.

## How to reproduce

Set the browser to a zone far from the workspace and compare a top-post date with its publish time.

## Why it matters

The Home #418 error seen twice in production was not reproduced; these are the real paths that can cause it.

## Where it lives

components/analytics/panels.tsx, components/campaigns/overview-tab.tsx, components/campaigns/performance-tab.tsx, components/team-panel.tsx, components/listening/ad-library.tsx

## The fix

formatInZone with the workspace zone; the team page passes the zone down; ad library days use timeZone UTC.

## Confirmed by

> P04 re-run 2026-12-03: Team invitation expiry shows "Dec 5, 2026, 10:19 AM"; 0 hydration errors across the screens.

## Rating effect

No score change.
