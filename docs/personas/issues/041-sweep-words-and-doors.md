# 041 — Wrong doors and wrong words: Settings goals, Generate, Media naming, video dates

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act full-screen sweep
**Surface:** Platform › /settings/general, /create/generate, /create/ugc, /brand/assets, /accounts, toasts
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

Settings › General › Goals › Change opened onboarding, which after saving carried on to the "First post" step. Generate said "This deployment has no text model set" and sent people to Media for pictures, which are made in Make with AI. Twelve messages called Media "the library" or "the content library". Talking videos showed "2026-12-03" and named an empty video "Video · 3 Dec" on the evening of Dec 2 in Los Angeles (UTC). Connected accounts stretched its list card to the side rail's height, leaving a 300px empty band. The plan editor repeated a React key when two files were too small for one size.

## What should have happened

Change goals in place; plain words and the one door per job; "Media" everywhere; dates in the workspace's time zone and the app's date style; cards only as tall as their content.

## How to reproduce

Open each screen; change goals from Settings; start a talking video after 4 PM Pacific.

## Why it matters

Each one is a moment where the customer is sent somewhere unexpected or reads a word the rest of the product does not use.

## Where it lives

components/settings/goals-dialog.tsx (new); app/app/[workspaceId]/settings/[section]/section-body.tsx; app/app/[workspaceId]/create/generate/page.tsx; lib/ugc/title.ts; lib/actions/ugc.ts; lib/actions/ugc-post.ts; app/app/[workspaceId]/create/ugc/page.tsx; components/brand/assets-form.tsx; components/accounts/screen.tsx; components/plan-editor/preview-parts.tsx; ten message strings

## The fix

A Goals window on Settings › General saves and stays. Generate says "AI writing is not switched on yet" and opens Make with AI. Messages say Media. Video titles and the list date use the workspace time zone and formatInZone. The accounts grid is items-start. Issue keys carry their position.

## Confirmed by

> Re-swept the screens at 390 and 1440; tests 1328 of 1328.

## Rating effect

—
