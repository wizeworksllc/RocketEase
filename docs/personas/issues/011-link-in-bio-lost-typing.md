# 011 — Link in bio dropped the address Tomás typed, could not reorder on a phone, and refused a phone number

**Status:** fixed
**Severity:** major
**Found by:** P02 · Herrera Mobile Detailing · act 5
**Surface:** Platform › Brand › Link in bio
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P02 re-run, 2026-12-02
**Blocked on:** —

## What happened

He typed a title, tapped the address box and typed the booking URL. Leaving the title saved it, and while it saved BOTH boxes were disabled, so the address never landed (DB: url empty). Reordering is drag-and-drop with a 20×16 handle; touch never fires HTML drag events. "+1 559-555-0199" was refused: "Links must start with http:// or https://".

## What should have happened

Typing never locks; links reorder by thumb; a phone number becomes a tap-to-call button.

## How to reproduce

Add link → type title → tap address → type → tap elsewhere. Address is empty.

## Why it matters

A booking link that silently did not save is the whole point of the page.

## Where it lives

`components/bio/link-row.tsx`, `components/bio/header-card.tsx`, `lib/bio/rules.ts`.

## The fix

Inputs are disabled only for people who cannot edit, never while a sibling saves. Phone shows ↑/↓ buttons (32px) in place of the grip. `normalizeUrl` turns a phone number or `tel:` into `tel:+digits` (still refuses `javascript:`/`data:`; tests added). Avatar select is page-sized.

## Confirmed by

> Re-ran P02 act 5: both addresses saved (`https://herreradetailing.example.com/book`, `tel:+15595550199`), "Move Call or text up" reordered, the live page opened for a stranger and "Book a detail" recorded a click and redirected.

## Rating effect

brand/links — Ease 4 → 8 (390)
