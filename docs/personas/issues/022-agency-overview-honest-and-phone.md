# 022 — Agency overview hid waiting approvals, printed raw time zones, and fell off a phone screen

**Status:** fixed
**Severity:** major
**Found by:** P03 · Pine & Pixel Studio · act 7
**Surface:** Platform › /agency (desktop and 390px)
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

Café Lumière had a request waiting for Priya, but the Approvals column showed "—" because it only counted overdue ones. Time zones read "America/Los_Angeles". "$0.00 0 cr" and "Not set" wrapped mid-cell; the per-client brand switch was labelled with the state it was NOT in. At 390px the 7-column workspace table ran off the right edge with no way to reach Enter, the per-client brand rows stuck out of their card, and the statements table squeezed its sentence to two words a line.

## What should have happened

Show every request that concerns you (overdue first); readable zones; a phone layout where Enter is always reachable.

## How to reproduce

Have one request pending in a client workspace; open /agency on desktop and at 390px.

## Why it matters

This is the agency owner's morning screen; a dash where work is waiting is a missed deadline.

## Where it lives

app/agency/page.tsx; components/agency/workspace-list.tsx (new); lib/approvals/due.ts (openRequestCounts); components/agency/{branding-section,client-brand-toggle,margin-table,statements-block}.tsx

## The fix

openRequestCounts() → "1 overdue · 2 waiting" / "None waiting"; tzLabel; one card per workspace below md; fixed label "Their own brand"; min widths so wide tables scroll instead of squeezing; "credits" spelled out.

## Confirmed by

> Re-opened /agency: "Café Lumière · 1 connected · 5 unresolved · 1 waiting"; at 390px three cards with Enter visible and the table hidden (display:none checked in the DOM).

## Rating effect

/agency Design 5 → 9, Ease 6 → 9
