# 007 — Nia's reply said "Sending…" until she reloaded the page

**Status:** fixed
**Severity:** major
**Found by:** P01 · Nia's Bakehouse · act 9
**Surface:** Platform › Inbox › conversation
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P01 re-run, 2026-12-02
**Blocked on:** —

## What happened

Nia answered Sarah Patterson and pressed **Send**. Six seconds later the bubble still said "· Sending…". The database said `sent`. The page never re-read it. The stat cards drew the same small line chart (new messages per day) under all four numbers, including "Average first response". The list was 285px wide, its select poked through the border, and Sarah's avatar read "SA" with the network badge on top of it.

## What should have happened

"Sending…" turns into "Sent" by itself. A chart sits only by the number it describes. Initials are first + last.

## How to reproduce

1. Inbox › Sarah Patterson.
2. Type a reply, press Send.
3. Wait without reloading. Every time.

## Why it matters

A reply that looks stuck gets sent twice. A chart under the wrong number says something false.

## Where it lives

`components/inbox/message-list.tsx`, `components/inbox/stats.tsx`, `components/inbox/queue.tsx`, `components/inbox-screen.tsx`.

## The fix

The thread re-reads every 3 s (up to 2 min) while any outbound message is queued, sending or confirming. Delivered shows a tick icon + "Sent" (was "✓✓"). The sparkline appears once, labelled "New messages, 7 days". The queue is a fixed 24rem column titled "Conversations" with full-width filters. One shared `lib/initials.ts` now makes initials in 14 places (Sarah Patterson → SP). Header controls are page size; "Compose" (which opened Create) now says "Create post".

## Confirmed by

> Re-ran P01 act 9 with Mike Chen: Send → "Sending…" at 2 s and 4 s → "Sent" at 6 s, no reload. Avatars read SP, MC, AH, JL, OM. Audit clean.

## Rating effect

Inbox › conversation — Ease 6 → 8 (1440)
