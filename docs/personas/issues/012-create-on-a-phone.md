# 012 — Create on a phone: a PDF stuck on "Processing…", hashtag sets only in Settings, a new draft called "Edit post"

**Status:** fixed
**Severity:** minor
**Found by:** P02 · Herrera Mobile Detailing · act 3, 4
**Surface:** Platform › Create, Quick create
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P02 re-run, 2026-12-02
**Blocked on:** —

## What happened

Dropping `price-list.pdf` into the media picker uploaded it and showed "Processing 1 file" for 90 s; it could never appear because posts take images and video only. The hashtag popover said "Create one in Settings", so saving a set meant leaving the post. His first post from onboarding was titled "Edit post". Quick create opened on "Select platforms" with his only account already ticked. Tap targets: #, # Sets, ←, Full editor, step bars (4px), UTM toggle, breadcrumb.

## What should have happened

Wrong files are refused with a reason; a set can be saved where the hashtags are; a draft is still being created.

## How to reproduce

Create → Add media → drop a PDF. / Type hashtags → # Sets.

## Why it matters

Every extra screen is a job he gives up between two cars.

## Where it lives

`composer/use-media-upload.ts`, `composer/media-picker.tsx`, new `composer/hashtag-save.tsx`, `composer/hashtag-sets.tsx`, `composer/index.tsx`, `composer/quick/index.tsx`, `composer/primary-content.tsx`, breadcrumbs in 4 screens.

## The fix

Non-image/video files are refused with a red toast naming the file. The popover offers "Save the 3 hashtags in this post as a set" (hidden once a set with those tags exists). Title is "Edit post" only for a post that is past draft. Quick create starts at Text when exactly one account exists. Targets raised to 32px+; breadcrumbs padded app-wide.

## Confirmed by

> Re-ran P02 acts 3–4: toast "price-list.pdf is not a picture or video…"; post published once with the Tacoma photo; set "Fresno detailing" saved in Create and inserted into a second post in one tap; Quick create opened on Text, survived a reload, scheduled 23:59 tonight.

## Rating effect

—
