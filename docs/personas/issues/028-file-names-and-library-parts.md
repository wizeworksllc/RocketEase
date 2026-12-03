# 028 — Made files had internal names, and every talking video filled Media with its parts

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act 3, standing
**Surface:** Platform › /content (Media)
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

The finished video was "ad-meta_reels_9x16-base.mp4"; every picture was "ai-image-2026-12-03-1.png". Media showed 25 files after one picture and one video: each line's voice, each line's clip, the joined speech track and the three ready-made faces.

## What should have happened

Name files from her words and the shape; show only what she made.

## How to reproduce

Make one talking video with three lines; open Media.

## Why it matters

Ease is thumbnails and names a person recognises. 15 parts she never asked for bury the 2 files she did.

## Where it lives

lib/media/render-name.ts (new); lib/media/{render-job,assembly-job,normalize}.ts; lib/ugc/stock-filter.ts (notMakingPart); app/app/[workspaceId]/content/page.tsx

## The fix

renderFileName(title, placement) gives new-to-yoga-start-the-year-somewhere-calm-9x16.mp4; AI files are named from the alt text. One WHERE clause hides parts made by ugc_ jobs (not derived), the joined speech track and stock faces, and every count on the page reads it.

## Confirmed by

> Media went from 25 files to 10; the new picture is rolled-mats-by-the-studio-window-morning-light-1.png.

## Rating effect

—
