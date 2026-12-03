# 023 — Removing a teammate took one click, left them getting notices, and a resubmitted post carried a broken schedule "T"

**Status:** fixed
**Severity:** major
**Found by:** P03 · Pine & Pixel Studio · act 8
**Surface:** Platform › Team, Approvals, notifications, onboarding
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

Remove deleted Jordan with no question. Reviews assigned to a removed person would wait forever. After removal, approving Jordan's post still wrote a notification (and could email) to Jordan, who can no longer open it. Signing in, Jordan landed on "Let's create your workspace" with no word that he had been removed. Separately, Jordan's resubmitted request showed "Schedule: T": Create glued an empty date and time into "T", and approving it would have answered "Scheduling failed".

## What should have happened

Ask first; hand assigned reviews back; notify members only; tell the removed person; never store a half schedule.

## How to reproduce

Team → Remove a creator with a pending request; approve it; sign in as the creator. For "T": reopen a sent-back post (no date kept) and Request approval.

## Why it matters

Removing staff is routine for agencies; a ghost reviewer or a wrong-day publish breaks client trust.

## Where it lives

components/team-panel.tsx; lib/actions/team.ts; lib/notifications.ts; app/onboarding/page.tsx; components/composer/use-composer.ts; lib/actions/approvals.ts; lib/time.ts (isWhen); components/approvals/preview.tsx

## The fix

ConfirmDialog "Remove Jordan Lee?" with what happens; membership delete + assignee release in one transaction, audited with the person's name; notify() skips non-members; onboarding note for invited-then-removed people; scheduleOnApprove only sent with both day and time, refused server-side otherwise, and ignored on display/approve if malformed.

## Confirmed by

> Dialog read "Remove Jordan Lee? They lose access…"; toast "Member removed."; Members (1); the bad request now shows no schedule and Approve gave "Approved."; Jordan's sign-in shows "You are no longer a member of the workspace you were invited to…". The non-member notice skip is confirmed by code and the full suite (1,326 tests), not by a second approval on screen.

## Rating effect

Team Ease 7 → 9; Approvals Ease 8 → 9
