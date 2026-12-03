# 026 — "Use in a post" opened Create with no picture while the file was still processing

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act 2
**Surface:** Platform › /create/make → /create
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

The made picture showed "Use in a post" the moment the vendor answered. The asset was still processing, so Create opened empty and a post with no media was saved.

## What should have happened

Keep showing "Making your picture" until every file is ready; then Create opens with the picture and its alt text.

## How to reproduce

Make a picture and click Use in a post within a second of it appearing.

## Why it matters

The one job of this screen is to hand a finished picture to a post. An empty post looks like the picture was lost.

## Where it lives

lib/make/job.ts (jobView, madeFiles); components/make/quick/made-result.tsx; components/make/quick/quick-maker.tsx (altText)

## The fix

MadeFile carries ready; the job view stays working until every asset is ready and fails if any failed. The brief is passed as alt text. The Create make strip hides when media is already attached.

## Confirmed by

> Post 7387ab24 opened with the picture and alt text and was scheduled for Jan 2 9:00.

## Rating effect

—
