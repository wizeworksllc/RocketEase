# 025 — The picture maker always said "not priced yet"

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act 2
**Surface:** Platform › /create/make (Picture)
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

Before making a picture, the cost line read "not priced yet", although a rate was set and the job charged 0.8 credits.

## What should have happened

Show the same number the job charges: "about 0.8 credits".

## How to reproduce

Set a mock-image rate; open Create › Make with AI › Picture; read the cost line.

## Why it matters

A person decides whether to spend from this line. "Not priced" next to a real charge is a promise the bill breaks.

## Where it lives

app/app/[workspaceId]/create/make/load.ts (cost)

## The fix

A still is priced per picture, not per second: the estimate now passes count for scene_still and duration only for video kinds.

## Confirmed by

> Hana made a picture: the line said about 0.8 credits and ai_usage recorded 0.8.

## Rating effect

—
