# 035 — 104 controls used a 23px button with 11px text

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act consistency sweep
**Surface:** Platform › every screen (Inbox, Settings, Reports, Listening, Approvals, Campaigns, Brand, Agency…)
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

Buttons, selects and inputs came in four sizes, and the smallest (xs) measured 23px tall with 11px text. 96 Button props and 8 class names used it, mixed beside 31px and 38px controls on the same row.

## What should have happened

One floor for every control: sm (31px, 12px text).

## How to reproduce

Open Inbox › a conversation: Resolve sat at 23px beside 38px selects.

## Why it matters

WCAG 2.2 AA asks for 24px targets and design.md sets 12px as the smallest label; mixed sizes on one row read as unfinished.

## Where it lives

46 files under components/ and app/; rule recorded in CLAUDE.md (Platform conventions)

## The fix

Every xs Button, btn-xs, select-xs, input-xs and checkbox-xs became sm. Avatars and progress bars keep xs. CLAUDE.md now names sm as the smallest control.

## Confirmed by

> 18 screens re-swept at 1440 and 390 after the change; no overflow from the larger controls.

## Rating effect

—
