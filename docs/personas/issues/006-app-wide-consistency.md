# 006 — Grey text too faint, tiny badges, emoji icons and mixed control sizes across the app

**Status:** fixed
**Severity:** design
**Found by:** P01 · Nia's Bakehouse · act 2–8
**Surface:** Platform › App-wide
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P01 re-run, 2026-12-02
**Blocked on:** —

## What happened

`text-secondary/70` measured ~3.5:1 (fails AA) in 468 places. Badges were 10px. Emoji stood in for icons (🗑 📱 🖥 💬 ⏱ ✉ ⚑ ⚠ 👋). Full-page form inputs were the small size; phone inputs under 16px made iOS zoom. Auth links and "i" buttons were under 24px to tap. A dead "Learn more →" sat under Home cards with no article behind it.

## What should have happened

One grey that passes AA, one badge size, line icons from the shared set, page-size controls, 16px inputs on phones, 24px targets.

## How to reproduce

Open Home, Create, Inbox, Brand, Settings at 1440 and 390.

## Why it matters

Inconsistency reads as unfinished; faint text and small targets fail WCAG 2.2 AA.

## Where it lives

Many files under `apps/platform/components` and `app`; `packages/ui/src/icons.tsx`; `app/globals.css`; `components/shared/hint.tsx`.

## The fix

`text-secondary/NN` → `text-secondary`; `Badge size="xs"` → `sm`; 11 new line icons in `@rocketease/ui/icons` replace the emoji; `size="sm"` removed from full-page form inputs; phone inputs forced to 16px in globals.css; the "i" trigger has a 26px hit area; auth links padded; `learn` prop removed.

## Confirmed by

> Re-ran P01 acts 2–8: layout audit clean on Create, Brand, Posts, Calendar and Analytics at 1440; Analytics clean at 390.

## Rating effect

—
