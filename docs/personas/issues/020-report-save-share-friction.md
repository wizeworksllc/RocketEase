# 020 — Saving and sharing a client report needed a typed name and recipient, used operator jargon, and broke on a phone

**Status:** fixed
**Severity:** major
**Found by:** P03 · Pine & Pixel Studio · act 6
**Surface:** Platform › Reports, share popover, /r/:token
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

Save as report opened with an empty name; Monthly refused with "Scheduled reports need at least one recipient" and an empty box. Fine print: "Every artifact records … re-checked against workspace membership"; history note: "PDF arrives when a Chromium renderer is configured for this deployment". Status "done" as a colour-only lowercase code. Share popover: label wrapped, hint cut ("At least 4 ch"), xs controls, and it promised "shows no workspace name" while the document shows it. On a phone the shared report put 3 cards in a row (text spilling out) and printed America/Los_Angeles.

## What should have happened

Sensible defaults, plain words, icon + label status, a truthful share note, a document that reflows.

## How to reproduce

Analytics → Save as report → Monthly → Save → Run now → Share → open the link signed out at 390px.

## Why it matters

This is the deliverable the agency sends its client.

## Where it lives

reports/page.tsx, reports-screen.tsx, reports/report-form.tsx, reports/run-status.tsx (new), reports/share-form.tsx, share-popover.tsx, lib/reports/render/{shell,sections,rollup}.tsx, app/r/[token]/report-view.tsx

## The fix

Default name "Performance · last 28 days" and the author as recipient; plain notes; RunStatus chip (Ready/Making/Waiting/Failed); stacked share form; truthful copy; auto-fit cards; tzLabel; screen-tall frame.

## Confirmed by

> Saved monthly (next run Jan 1, 2027, 8:00 AM); link opened signed out on desktop and 390px with one card per row and "America/Los Angeles".

## Rating effect

Reports Design 6 → 9, Ease 6 → 9
