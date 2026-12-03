# 034 — Media showed a blank side column, a dead list button, "0 KB" and a scan line that contradicted itself

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act standing
**Surface:** Platform › /content (Media)
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

With nothing selected, a dashed "Select an asset" box held a full column and left a tall blank area; file names cut to "rolled-…". "List view (coming soon)" did nothing; Saved templates "View all" was plain text. Small files said 0 KB. The scan row said "Clean · Not Scanned: No Scanner Is Configured".

## What should have happened

Files take the width until one is chosen; every control works; sizes and scan state say what is true.

## How to reproduce

Open Media with a few AI pictures and click one.

## Why it matters

The library is where people find what they made; blank space and dead buttons make it feel unfinished.

## Where it lives

components/library-screen.tsx; components/library/{grid,types,icons,detail-panel}.tsx; lib/assets/scan-note.ts (scanLabel)

## The fix

Panel only when a file is chosen; container-query columns; removed the dead toggle; View all opens Templates; bytes under 1 KB; scanLabel never says Clean for an unchecked file.

## Confirmed by

> Re-shot at 1440 with and without a selection: full-width grid, readable names, panel on click.

## Rating effect

—
