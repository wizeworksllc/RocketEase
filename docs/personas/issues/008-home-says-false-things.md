# 008 — Home said "5 simple steps" over 6, and "No campaigns yet" no matter what

**Status:** fixed
**Severity:** major
**Found by:** P01 · Nia's Bakehouse · act 8
**Surface:** Platform › Home
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P01 re-run, 2026-12-02
**Blocked on:** —

## What happened

The checklist heading read "Get started in 5 simple steps" over six steps; the sixth sat alone on a second row. Step icons were glyphs (◎ ◆ ✎ 👥 ✈). The Campaigns card always rendered "No campaigns yet" — it never queried campaigns. "Top posts" listed the most recently edited posts with "Engagement ranking arrives with analytics" while Analytics already ranked them. The help card promised "chat with our support team"; only email exists. Channel health was a lowercase colour badge "healthy". The Recommendations empty state had an empty dashed box.

## What should have happened

Counts that match, a real campaigns list, top posts ranked like Analytics, no promised chat, status as dot + label.

## How to reproduce

Open Home as an owner with one published post. Create a campaign: Home still says none.

## Why it matters

Home is the first screen every day. Two of its sentences were false.

## Where it lives

`app/app/[workspaceId]/home/page.tsx`, `checklist.tsx`; new `home/cards.tsx`; `components/recommendations/panel.tsx`; `components/overview-card.tsx`.

## The fix

Heading counts its steps; six columns at xl; line icons (Target, Palette, Pencil, People, Send; two new ones in `@rocketease/ui/icons`). The open step's button is primary. `TopPostsBody` ranks by engagement over Analytics' 28 days and falls back to recent posts with an honest note. `CampaignsBody` lists draft/active/paused campaigns. `ChannelState` is the dot + label used on Connected accounts. Empty states centre in their card; the dashed box is gone; help copy says "email".

## Confirmed by

> Re-ran P01 Home at 1440: "Get started in 6 steps" on one row, "Meet Tomás… 748 · Engagement, last 28 days", "• Healthy", audit clean. Campaigns list re-proved in P04 act 5.

## Rating effect

Home — Design 6 → 8, Ease 6 → 8 (1440)
