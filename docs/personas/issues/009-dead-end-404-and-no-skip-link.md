# 009 — A wrong link showed a bare "This page could not be found." and the keyboard had 18 stops before the page

**Status:** fixed
**Severity:** minor
**Found by:** P01 · Nia's Bakehouse · act standing checks
**Surface:** Platform › App-wide
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P01 re-run, 2026-12-02
**Blocked on:** —

## What happened

Opening another bakery's post id gave Next.js's default black-on-white "404 This page could not be found." with no way back. Keyboard: the first Tab went to the logo, and the page began at stop 19.

## What should have happened

A 404 in RocketEase's words with a way home; a "Skip to content" link first (WCAG 2.4.1).

## How to reproduce

Open `/app/<your workspace>/posts/<someone else's post id>`. Press Tab on any app page.

## Why it matters

Dead ends and long tab paths are where keyboard and screen-reader users give up.

## Where it lives

`app/not-found.tsx`, `app/app/[workspaceId]/not-found.tsx`, `components/app-shell.tsx`.

## The fix

Root and workspace not-found pages (the workspace one renders inside the shell and does not say whether the thing exists). Skip link first in the shell, targeting `#content`.

## Confirmed by

> Re-ran as Nia: foreign post id → "We can't find that" inside her shell with Go to Home; `/nothing-here` → "We can't find that page". Tab → "Skip to content", Enter, Tab → "Make with AI".

## Rating effect

—
