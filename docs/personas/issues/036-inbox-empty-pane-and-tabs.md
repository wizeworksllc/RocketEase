# 036 — Inbox: an empty reading pane, wrapping tabs, coloured tags and a bare dash

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act consistency sweep
**Surface:** Platform › /inbox, /inbox/[conversationId]
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

With nothing open, a 600px pane said only "Select a conversation". Seven tabs wrapped onto two rows in a 24rem column. Average first response showed a bare "—"; "5 past response target" was red text with no icon and wrapped beside the chart. Snooze looked like plain text and Resolve sat alone on a second row. Contact tags cycled green, blue and amber. "Details" held a lone "+". On a phone the back arrow was 12x20 and View post 16px tall. An empty Flagged tab said "No open conversations. Nice work."

## What should have happened

Name the next conversation to open; four tabs plus More; a reason for a missing number; icon + label for status; neutral tags; tappable controls; an empty message that names the list.

## How to reproduce

Open the Inbox with five open conversations, then the Flagged tab, then one conversation, at 1440 and 390.

## Why it matters

The Inbox is where replies go out; every extra look or tap is a slower answer to a customer.

## Where it lives

components/inbox-screen.tsx; components/inbox/{next-up (new),queue-tabs (new),queue,stats,thread,snooze-popover,context-panel}.tsx

## The fix

NextUp names the overdue, then unread, then oldest conversation with an Open button (it never opens one for you, so nothing is marked read unseen). QueueTabs shows All, Unread, Mentions, DMs and More. MissingValue with a reason; ! before overdue notes and the badge; Snooze outline beside Resolve; tags in one neutral style; "+ Add tag"; 32px back arrow; an empty list spans the full width.

## Confirmed by

> Re-shot /inbox, ?tab=flagged and one conversation at 1440 and 390: audits clean.

## Rating effect

—
