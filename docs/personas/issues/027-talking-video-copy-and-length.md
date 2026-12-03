# 027 — Person talking showed another company's sample words and the wrong length

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act 3
**Surface:** Platform › /create/make/talking/[ugcId]
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

The caption preview said "the slow query is right there" and the brief placeholder was a WizeLens line, in a yoga studio's workspace. The finished video said "about 14 s" for a 6 s file. With no call to action, the end card line and placeholder still promised one. The aside priced an empty script.

## What should have happened

Preview her own first line; describe the end card as it will render; show the measured length.

## How to reproduce

Start a talking video for any non-WizeLens brand; read the captions preview; make it; compare the length shown with the file.

## Why it matters

Sample words from another business read as a leak, and a wrong length makes every other number on the page suspect.

## Where it lives

components/make/talking/{captions-section,brief-section,end-card-section,result,make-aside,types}.tsx; app/app/[workspaceId]/create/make/talking/[ugcId]/cards.ts

## The fix

sampleOf() takes the first phrase of her first line; neutral placeholders; cardLine and help text follow whether there is a CTA; length comes from the probed asset duration; an empty script says nothing to make yet.

## Confirmed by

> Maya's 3-line video showed "New to yoga?" in the preview and the measured 6 s length.

## Rating effect

—
