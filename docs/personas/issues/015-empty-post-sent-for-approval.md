# 015 — An empty post (no text, no media) could be sent for approval and would have published

**Status:** fixed
**Severity:** major
**Found by:** P03 · Pine & Pixel Studio · act 3
**Surface:** Platform › Create → Request approval; every publish path
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

A post with no text and no media went to Priya as "Post · 2 Dec"; the approval snapshot had sharedText "". The shared capability validator had no empty-post rule, so schedule and publish would have accepted it too.

## What should have happened

Refused on every path with one sentence.

## How to reproduce

Create, select a channel, leave the text empty, Request approval.

## Why it matters

A reviewer approving nothing, or a blank post going live on a client's page.

## Where it lives

packages/providers/src/validate.ts

## The fix

empty_post error in validateAgainstCapabilities: "This post is empty. Write some text or add a picture or video." (a picture with no caption still passes). Test added.

## Confirmed by

> providers vitest 280/280 incl. the new case; Priya then rejected the empty request with a comment (Act 5).

## Rating effect

Create Ease unchanged at 8
