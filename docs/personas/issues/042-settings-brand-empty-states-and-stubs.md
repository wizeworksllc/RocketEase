# 042 — Settings and Brand: four empty-state styles, a stub page, a typed handle we already knew, and a promise with no screen

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act full-screen sweep
**Surface:** Platform › /settings/{inbox,api,automations,recycling,hashtags,rights,tracking,accounts,billing,general}, /brand/{visual,channels,audiences}, /create/plan/[id]
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

Empty lists came four ways: an empty table with headers (Saved replies, API keys, Automations), plain text (Recycling, Hashtag sets) and a dashed box (Rights, Tracking). Settings › Connected accounts said only that its settings "arrive with the feature they govern". Brand › Channel presence asked for a handle the connected account already had, so the End card said "No handle yet". Audiences opened with "Who each post is angled at" twice under a second "Audiences" heading. Rights said media rights live "in Content". The Billing notice was a solid blue block. Visual identity's Logos heading touched the intro. The plan editor told people to "pick or generate audio in the library" — no screen sets plan audio — and on a phone its accept note was one word wide.

## What should have happened

One empty state everywhere; every section does something or points to where it is done; nothing typed twice; no promise without a screen.

## How to reproduce

Open each Settings and Brand section for a new workspace at 1440 and 390.

## Why it matters

A first-week customer opens every Settings page once; four styles and a dead page read as unfinished.

## Where it lives

components/shared/empty-note.tsx (new); components/settings/{saved-replies,api-keys,hashtag-sets,rights-grants,tracking-sources}.tsx, settings/{automations,recycling}/index.tsx, settings/billing/index.tsx; app/app/[workspaceId]/settings/[section]/section-body.tsx; components/brand/{channels-form,audiences-form,logos-panel}.tsx; app/app/[workspaceId]/brand/[section]/load.ts; components/plan-editor/{audio-panel,preview-parts}.tsx; app/app/[workspaceId]/create/empty-states.tsx

## The fix

EmptyNote (dashed box) replaces every empty table and bare line. Settings › Connected accounts links to the real page. Channel presence offers "Use @handle from the connected account" under an empty Handle (still saved by the person). Audiences has one intro. "Media" not "Content". Billing notice is soft. The plan editor says each shot keeps its own sound and music is added on the post in Create, and stacks its accept note above the buttons under sm.

## Confirmed by

> Used the handle suggestion and saved: kit shows @demobrand. Re-swept the changed screens at 1440 and 390; tests 1328 of 1328.

## Rating effect

—
