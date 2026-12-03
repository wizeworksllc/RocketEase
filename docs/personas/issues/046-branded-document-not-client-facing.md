# 046 — Choosing "Branded document (clients)" did not make the report client-facing

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act gap sweep (reports)
**Surface:** Platform › reports/[reportId]
**Filed:** 2026-12-03
**Fixed:** 2026-12-03
**Confirmed by:** P04 re-run, 2026-12-03
**Blocked on:** —

## What happened

Picking the branded format left Client-facing off, so the outside recipient list stayed hidden. The "← Reports" link was 17px tall on a phone.

## What should have happened

Choosing the client document turns Client-facing on. The back link is a comfortable tap target.

## How to reproduce

Open a saved report, pick Branded document, look for the outside recipients panel.

## Why it matters

The name says clients; the person should not have to find a second switch.

## Where it lives

apps/platform/components/reports/report-delivery.tsx, app/app/[workspaceId]/reports/[reportId]/page.tsx

## The fix

pickFormat sets clientFacing when the format is html; the link gets inline-block py-1.

## Confirmed by

> P04 re-run 2026-12-03: picking the branded document showed the outside recipients panel; audit clean at 1440 and 390.

## Rating effect

reports/[reportId]: — → Design 9, Ease 8 (two related settings still live in one long form).
