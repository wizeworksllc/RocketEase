# 043 — The public capabilities page was 1,385px wide on a phone

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act full-screen sweep
**Surface:** Platform › /capabilities at 390 and 1440
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

On a phone the whole page zoomed out to 1,385px, so every word was tiny. The network table had its own scroll box, but each cell's screen-reader label is position:absolute and the box was not a positioning parent, so 200 hidden labels escaped it and widened the page. On desktop the last column (Delivery webhooks) was cut off, and the Why cards stretched to their neighbour's height with up to 430px of empty space.

## What should have happened

The page is the phone's width; the table scrolls inside its box; every column shows on desktop; cards fit their text.

## How to reproduce

Open /capabilities at 390px and compare document.scrollWidth to 390.

## Why it matters

This is a public page a prospect opens before signing up, often from a phone.

## Where it lives

components/capabilities/{matrix,notes}.tsx; the same guard on components/make/talking/picture-picker.tsx and components/posts/posts-filters.tsx; components/accounts/credentials-form.tsx (help link padding); components/plan-editor/audio-panel.tsx (range-xs)

## The fix

The scroll box is relative, so absolute children stay inside it (added to the other two scroll strips that hold hidden labels). Cells use px-2. The Why cards flow in two CSS columns with break-inside-avoid. The Bluesky help link is padded; the plan editor's last xs slider is sm.

## Confirmed by

> document.scrollWidth is 390 at 390px; desktop sweep clean at 1440.

## Rating effect

—
