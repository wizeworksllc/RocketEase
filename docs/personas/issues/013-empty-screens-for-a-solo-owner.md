# 013 — Screens Tomás does not use were noisy or unclear when empty

**Status:** fixed
**Severity:** minor
**Found by:** P02 · Herrera Mobile Detailing · act 2, 6
**Surface:** Platform › Approvals, Recommendations, account select, onboarding
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P02 re-run, 2026-12-02
**Blocked on:** —

## What happened

Approvals with no requests showed a sort, two filters, six zero tabs and "Select a request to review it." Recommendations said "minimum sample sizes … until the numbers can be defended." Account select showed initials "D(" for "Demo Brand (Outlet)" and a Read-only reason running out of its box. Onboarding "Skip for now" and "Exit onboarding" were 20px tall.

## What should have happened

An empty screen says what it is for and the one thing to do.

## How to reproduce

New solo workspace → Approvals; More → Analytics recommendations; connect Demo network.

## Why it matters

P02 proves the product with its headline features unused.

## Where it lives

new `components/approvals/empty.tsx`, `approvals-screen.tsx`, `recommendations/panel.tsx`, `lib/initials.ts`, `channel-select-form.tsx`, onboarding steps.

## The fix

Approvals shows one card ("No approval requests yet … pick Request approval in Create") until the first request or filter. Plain recommendations copy. Initials skip brackets and symbols. Read-only reason wraps under the badge. Skip/Exit are real ghost buttons.

## Confirmed by

> Re-ran P02 at 390px: account select shows DB/DB/DB and the full reason; Approvals shows the one card; onboarding audit clean.

## Rating effect

—
