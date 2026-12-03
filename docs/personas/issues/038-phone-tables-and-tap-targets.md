# 038 — On a phone, Sessions and Ads tables ran off the screen and five links were too small to tap

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act consistency sweep
**Surface:** Platform › /settings/security, /campaigns/[id] (Overview, Ads), /analytics/recommendations, /create/make
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

Sessions was a four-column table: at 390px the IP was cut and Last active and Sign out were off screen. The Ads tab drew an empty nine-column table that scrolled sideways, and its empty text named an internal file (flows.md). "Why we think this", "View all", "Your talking videos" and the voice chips were 16–20px tall; the Ads tab was 23px wide.

## What should have happened

Rows that fit the width; no table when there is nothing in it; every target at least 24px.

## How to reproduce

Open each screen at 390px.

## Why it matters

A sign-out button you cannot reach on a phone is a security control that does not work there.

## Where it lives

components/security/sessions.tsx; components/campaigns/{ads-tab,overview-tab,detail-screen}.tsx; components/recommendations/evidence.tsx; components/library-screen.tsx; app/app/[workspaceId]/create/make/page.tsx; components/make/talking/voice-picker.tsx

## The fix

Sessions is a list (device, last active · IP, Sign out); the session time is rendered in the viewer's zone without a hydration mismatch. The ads table only renders with rows; plain empty text. inline-block py-1 on the small links, min-w-6 on tabs, the voice name button fills its 44px chip.

## Confirmed by

> Re-swept Security, the campaign Overview and Ads tabs, Recommendations, Make with AI and Person talking at 390 and 1440: all clean (the only remaining flags are the hidden file input and the deliberate Add-a-face tile).

## Rating effect

—
