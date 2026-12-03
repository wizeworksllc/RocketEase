# 050 — A big logo file was refused instead of made smaller

**Status:** fixed
**Severity:** major
**Found by:** P04 · Lumen Yoga Studio · act hard case: 40 MB logo
**Surface:** Platform › Brand › Visual identity, Agency branding
**Filed:** 2026-12-03
**Fixed:** 2026-12-03
**Confirmed by:** P04 re-run, 2026-12-03
**Blocked on:** —

## What happened

A 40 MB PNG (and any logo over 512 KB, which many real logo exports are) was refused with "Logos must be under 512 KB". The person had no tool to fix that.

## What should have happened

Pictures over the limit are made smaller in the browser before upload, transparency kept; SVG is never changed; the toast says it was resized. Only a file that cannot be made to fit is refused, with what to do.

## How to reproduce

Upload a 40 MB PNG as the Primary logo.

## Why it matters

Ease is the product: the person should never need another app to finish a step.

## Where it lives

apps/platform/lib/brand/fit-logo.ts (new), components/brand/logos-panel.tsx, components/agency/logo-panel.tsx, lib/actions/brand/logos.ts, lib/actions/agency/branding.ts, lib/reports/branding.ts

## The fix

fitLogo tries 2048 → 600 px edges as PNG then WebP until one is under 512 KB. One MAX_LOGO_BYTES for all three readers. Help text and refusal reworded.

## Confirmed by

> P04 re-run 2026-12-03: the 40 MB file saved as a 490 KB WebP; a 0.7 MB photo logo saved with "Logo saved. It was over 512 KB, so it was resized to fit."; the logo shows on Brand and Brand › Visual identity.

## Rating effect

No score change (Brand rows already 9).
