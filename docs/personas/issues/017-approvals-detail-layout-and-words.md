# 017 — Approvals: list box stretched into a white void, raw dates, wrong version label, jargon and misaligned buttons

**Status:** fixed
**Severity:** minor
**Found by:** P03 · Pine & Pixel Studio · act 4
**Surface:** Platform › Approvals, Settings › Team (policies), Create
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

With 2 requests the list box stretched 605px past its rows. Text posts showed an empty grey square. "Open post ↗" broke over two lines. Schedule read "2026-12-02 19:00". After approval the version still said "(under review)". Timeline said "Pending Review". Reject was centred, Withdraw left-aligned. "Decided. Decisions are immutable…". Policies read "· SoD" and "separation of duty". Create offered a disabled "Add to queue (soon)".

## What should have happened

Boxes as tall as their content; readable dates; the version's real state; plain words; one button column.

## How to reproduce

Open a request with two in the queue; approve it; read the panel.

## Why it matters

This is the screen an agency owner lives in.

## Where it lives

components/approvals-screen.tsx, approvals/detail.tsx, approvals/preview.tsx, approvals/page.tsx, approval-policies*.tsx, composer/destination-panel.tsx, lib/time.ts (wallTimeLabel), lib/approvals/rules.ts (DECISION_WORD)

## The fix

items-start grid; "Aa" tile for text posts; nowrap link; wallTimeLabel(); VERSION_STATE; DECISION_WORD shared; full-width ghost buttons; plain decided sentence; "authors can't approve their own"; queue option removed.

## Confirmed by

> Re-opened the rejected request: "Version 1 (rejected)", "Schedule Dec 2, 2026, 7:00 PM", "This request was rejected. If the post changes, it needs a new review."

## Rating effect

Approvals Design 7 → 9
