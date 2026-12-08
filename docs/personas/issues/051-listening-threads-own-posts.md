# 051 — Threads Listening showed the account's own posts and claimed public search

**Status:** fixed
**Severity:** major
**Found by:** WizeLens (production) · Brandon's own workspace · act Listening with real results
**Surface:** Platform › Analytics › Listening (production, WizeLens)
**Filed:** 2026-12-03
**Fixed:** 2026-12-03
**Confirmed by:** WizeLens (production) re-run, 2026-12-03
**Blocked on:** —

## What happened

A query for wizelens, observability and opentelemetry on Threads returned 3 hits, all WizeLens's own @wize.works posts, under a page that says nothing here is a mention of your own accounts. observability and opentelemetry found nothing in 7 days. Meta's keyword-search doc says an app not approved for threads_keyword_search searches only the signed-in user's own posts. The coverage list still said Threads covered public posts. The New query window ticked Bluesky (not connected) and left Threads (connected) unticked.

## What should have happened

Posts by the workspace's own accounts never appear as mentions. Threads says plainly that, until Meta approves public search, it finds only your own posts, which are left out. A new query ticks only networks that can return something.

## How to reproduce

In a workspace with Threads connected, create a query for a word in one of its own posts and check now.

## Why it matters

A feed of our own posts presented as listening is measurement that is not there. Never present absence as measurement.

## Where it lives

apps/platform/lib/listening/own.ts (new), lib/listening/credentials.ts (ownHandles), lib/listening/check.ts, lib/listening/coverage.ts (THREADS_PUBLIC_SEARCH), lib/listening/screen.ts, components/listening/query-dialog.tsx

## The fix

withoutOwn drops posts whose author handle is any of the workspace's channels on that network, before hits are written. THREADS_PUBLIC_SEARCH = false (with the doc and date) marks Threads not covered and adds the reason to its line; set it true when Meta approves the permission. The window ticks only ready networks.

## Confirmed by

> Local 2026-12-03: window ticks nothing when no network is ready; Threads line reads the own-posts reason; own.test.ts passes. Production 2026-12-03 (`4b85002`): the query was made again with Threads ticked; the check ran with no error, found 0 (own posts left out), and Networks we can search read "Bluesky, YouTube".
> For Meta App Review, the `listening.threads_review` beta (operator console) keeps own posts and ticks Threads for one organization, so the screencast and the reviewer see real results.

## Rating effect

Listening: Ease 9 → 8 until Meta approves Threads public search (a real gap, now stated).
