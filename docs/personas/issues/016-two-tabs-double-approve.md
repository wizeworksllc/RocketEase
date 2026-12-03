# 016 — Approving the same request from two tabs wrote two decisions and two notifications

**Status:** fixed
**Severity:** major
**Found by:** P03 · Pine & Pixel Studio · act 4
**Surface:** Platform › Approvals
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

Two tabs on the same request, Approve in both: approval_decision had 2 "approved" rows, automation.evaluate ran twice, Jordan got two "approved" notices. The pending check ran before the write, outside the transaction.

## What should have happened

One decision; the second tab is told someone already decided.

## How to reproduce

Open approvals?request=<id> in two tabs; Approve in tab 1, then in tab 2.

## Why it matters

Agencies review in several tabs; double decisions corrupt the audit trail and can double-schedule.

## Where it lives

lib/actions/approvals.ts decideRequest

## The fix

The transaction claims the request with UPDATE … WHERE state='pending' RETURNING; no row means "Someone decided this request a moment ago. Refresh to see the decision."

## Confirmed by

> Act 5 re-run: Reject in tab 1, Approve in stale tab 2 → tab 2 toast "This request was already rejected."; exactly 1 decision row.

## Rating effect

Approvals Ease 8 → 9
