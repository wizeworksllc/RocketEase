# 002 — The post page said "content disclosure set" and "v1 · schedule"

**Status:** fixed
**Severity:** copy
**Found by:** P01 · Nia's Bakehouse · act 6
**Surface:** Platform › Posts › post detail
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P01 re-run, 2026-12-02
**Blocked on:** —

## What happened

Activity listed `content disclosure set`, `content create`, `content schedule`. Versions said `v2 · schedule`. Status chips were colour only. Unschedule and Duplicate were bare text next to bordered buttons.

## What should have happened

Plain words ("AI label set", "Created", "Scheduled"), a status chip with an icon, and buttons that look alike.

## How to reproduce

Open any scheduled post. Every time.

## Why it matters

Nia cannot read her own history. Status by colour alone breaks the design rule.

## Where it lives

`components/post-detail/side-panels.tsx`, `components/post-actions.tsx`, `app/app/[workspaceId]/posts/[postId]/page.tsx`, `components/post-detail/destinations.tsx`.

## The fix

Audit codes map to words (unknown codes fall back to spaced text). Header and destination rows use `PostStatusChip` (icon + label; it now takes `sentToDrafts` and `size`). Reschedule, Unschedule and Duplicate are all outline buttons.

## Confirmed by

> Re-ran P01 act 6: post page shows a "Scheduled" chip with a clock icon, Activity "Scheduled / AI label set / Created", Versions "v2 · Scheduled", three equal buttons.

## Rating effect

—
