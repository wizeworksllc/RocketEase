# RocketEase — screen ratings

**Version:** 1.0
**Author:** Claude (persona round 1)
**Last Updated:** 2026-12-02

Every screen in RocketEase, scored on **Design** and **Ease** as the personas open
them. How and when to score is RULE #6 in [RULEBOOK.md](RULEBOOK.md); this file is
where the numbers live.

**Scored so far: 0 of 72 screens.** Update that line as rows fill in —
it is the denominator, and a rating file that does not show what it has not looked
at is the same lie as an empty issue list.

## The two axes

| Axis | The question |
| --- | --- |
| **Design** | Is it on-system and well-composed? Real components and tokens, real color doing real work (not a grey screen), hierarchy from scale and weight, holds at 360px, and the waiting / empty / error states all present and right |
| **Ease** | Could this person do the job without help? Findable, one home per concern, the data they need already on screen, no dead ends, words they use, an obvious next step — and reachable by keyboard and by thumb |

Both are reported. A beautiful screen nobody can operate is not an 8; a plain
screen that gets the job done in two taps is not a 4. Where one number is wanted,
quote the lower.

**Score it in the one light theme and at 360px, or do not score it.** A number taken in one
theme at one width is a guess about the other three.

| Score | Means |
| --- | --- |
| 9–10 | Nothing to fix. A 10 needs a reason written in the gap column |
| 7–8 | Right, with named nits |
| 5–6 | Works; they needed a second look or a second attempt |
| 3–4 | They got there by persistence, or it looks unfinished |
| 1–2 | They would stop, ask somebody, or leave |

**The deductions are the point.** Every scored row carries a **gap to 10** — the
specific thing that would raise it. Anything in that column which is a real defect
becomes an issue and is fixed on the spot (RULE #3), then the row is re-scored
keeping both numbers: `5 → 8`.

A screen no persona reached stays `—`. **Never infer a score** from the code, from
a sibling screen, or from the fact that it typechecks.

## How to fill a row

| Column | What goes in it |
| --- | --- |
| Screen | as printed. A title computed from the record it holds is written "depends on what is open" |
| Key | the surface key or route — what the address bar uses |
| Design | `1`–`10`, or `4 → 8` after a fix |
| Ease | same |
| Gap to 10 | one short phrase. If it is a defect, add `#NNN` |
| Persona | who opened it — `P03`. Several may score the same screen; keep the latest and note the earlier in the gap column if it differed |

## Not a screen, and so not a row

Chrome every screen shares — a status bar, the nav menus, global search, a window
or tab title. Score each once in an issue and link to that issue from here, so the
judgment exists somewhere findable rather than not at all.

## Screens deliberately excluded

None. Every page.tsx is listed. Dialogs and drawers are scored inside the screen that opens them.

**Widths:** every screen is scored at 1440px (desktop) and 390px (phone), and checked at 360px.

---

### Public, sign-in and onboarding — 9 screens

| Screen | Key | Design | Ease | Gap to 10 | Persona |
| --- | --- | --- | --- | --- | --- |
| / | `/` | — | — | | |
| /agency | `/agency` | — | — | | |
| /capabilities | `/capabilities` | — | — | | |
| /login | `/login` | — | — | | |
| /login/2fa | `/login/2fa` | — | — | | |
| /onboarding | `/onboarding` | — | — | | |
| /onboarding/goals | `/onboarding/goals` | — | — | | |
| /onboarding/workspace | `/onboarding/workspace` | — | — | | |
| /signup | `/signup` | — | — | | |

### Workspace — 35 screens

| Screen | Key | Design | Ease | Gap to 10 | Persona |
| --- | --- | --- | --- | --- | --- |
| accounts | `/app/[workspaceId]/accounts` | — | — | | |
| accounts/connect/[provider] | `/app/[workspaceId]/accounts/connect/[provider]` | — | — | | |
| accounts/select/[connectionId] | `/app/[workspaceId]/accounts/select/[connectionId]` | — | — | | |
| analytics | `/app/[workspaceId]/analytics` | — | — | | |
| analytics/listening | `/app/[workspaceId]/analytics/listening` | — | — | | |
| analytics/recommendations | `/app/[workspaceId]/analytics/recommendations` | — | — | | |
| approvals | `/app/[workspaceId]/approvals` | — | — | | |
| brand | `/app/[workspaceId]/brand` | — | — | | |
| brand/end-card | `/app/[workspaceId]/brand/end-card` | — | — | | |
| brand/links | `/app/[workspaceId]/brand/links` | — | — | | |
| calendar | `/app/[workspaceId]/calendar` | — | — | | |
| campaigns | `/app/[workspaceId]/campaigns` | — | — | | |
| campaigns/[campaignId] | `/app/[workspaceId]/campaigns/[campaignId]` | — | — | | |
| content | `/app/[workspaceId]/content` | — | — | | |
| create | `/app/[workspaceId]/create` | — | — | | |
| create/generate | `/app/[workspaceId]/create/generate` | — | — | | |
| create/make | `/app/[workspaceId]/create/make` | — | — | | |
| create/make/faces | `/app/[workspaceId]/create/make/faces` | — | — | | |
| create/make/talking | `/app/[workspaceId]/create/make/talking` | — | — | | |
| create/make/talking/[ugcId] | `/app/[workspaceId]/create/make/talking/[ugcId]` | — | — | | |
| create/plan/[contentItemId] | `/app/[workspaceId]/create/plan/[contentItemId]` | — | — | | |
| create/quick | `/app/[workspaceId]/create/quick` | — | — | | |
| create/ugc | `/app/[workspaceId]/create/ugc` | — | — | | |
| create/ugc/[ugcId] | `/app/[workspaceId]/create/ugc/[ugcId]` | — | — | | |
| create/ugc/presenters | `/app/[workspaceId]/create/ugc/presenters` | — | — | | |
| grid | `/app/[workspaceId]/grid` | — | — | | |
| home | `/app/[workspaceId]/home` | — | — | | |
| inbox | `/app/[workspaceId]/inbox` | — | — | | |
| inbox/[conversationId] | `/app/[workspaceId]/inbox/[conversationId]` | — | — | | |
| notifications | `/app/[workspaceId]/notifications` | — | — | | |
| posts | `/app/[workspaceId]/posts` | — | — | | |
| posts/[postId] | `/app/[workspaceId]/posts/[postId]` | — | — | | |
| reports | `/app/[workspaceId]/reports` | — | — | | |
| reports/[reportId] | `/app/[workspaceId]/reports/[reportId]` | — | — | | |
| team | `/app/[workspaceId]/team` | — | — | | |

### Settings — 15 screens

| Screen | Key | Design | Ease | Gap to 10 | Persona |
| --- | --- | --- | --- | --- | --- |
| Settings › General | `/app/[workspaceId]/settings/general` | — | — | | |
| Settings › Team and roles | `/app/[workspaceId]/settings/team` | — | — | | |
| Settings › Notifications | `/app/[workspaceId]/settings/notifications` | — | — | | |
| Settings › Inbox | `/app/[workspaceId]/settings/inbox` | — | — | | |
| Settings › Automations | `/app/[workspaceId]/settings/automations` | — | — | | |
| Settings › Recycling | `/app/[workspaceId]/settings/recycling` | — | — | | |
| Settings › Hashtag sets | `/app/[workspaceId]/settings/hashtags` | — | — | | |
| Settings › Tracking | `/app/[workspaceId]/settings/tracking` | — | — | | |
| Settings › Rights and authorisations | `/app/[workspaceId]/settings/rights` | — | — | | |
| Settings › Connected accounts | `/app/[workspaceId]/settings/accounts` | — | — | | |
| Settings › API keys | `/app/[workspaceId]/settings/api` | — | — | | |
| Settings › Billing | `/app/[workspaceId]/settings/billing` | — | — | | |
| Settings › Security | `/app/[workspaceId]/settings/security` | — | — | | |
| Settings › Single sign-on | `/app/[workspaceId]/settings/sso` | — | — | | |
| Settings › Audit log | `/app/[workspaceId]/settings/audit` | — | — | | |

### Brand — 8 screens

| Screen | Key | Design | Ease | Gap to 10 | Persona |
| --- | --- | --- | --- | --- | --- |
| Brand › Identity | `/app/[workspaceId]/brand/identity` | — | — | | |
| Brand › Voice | `/app/[workspaceId]/brand/voice` | — | — | | |
| Brand › Visual identity | `/app/[workspaceId]/brand/visual` | — | — | | |
| Brand › Messaging | `/app/[workspaceId]/brand/messaging` | — | — | | |
| Brand › Audiences | `/app/[workspaceId]/brand/audiences` | — | — | | |
| Brand › Rules | `/app/[workspaceId]/brand/rules` | — | — | | |
| Brand › Assets | `/app/[workspaceId]/brand/assets` | — | — | | |
| Brand › Channel presence | `/app/[workspaceId]/brand/channels` | — | — | | |

### Shared and public links — 5 screens

| Screen | Key | Design | Ease | Gap to 10 | Persona |
| --- | --- | --- | --- | --- | --- |
| /data-deletion/[code] | `/data-deletion/[code]` | — | — | | |
| /invite/[token] | `/invite/[token]` | — | — | | |
| /l/[slug] | `/l/[slug]` | — | — | | |
| /r/[token] | `/r/[token]` | — | — | | |
| /r/confirm/[token] | `/r/confirm/[token]` | — | — | | |

---

## How this list was built

`node gen-rating.mjs` walks `apps/platform/app/**/page.tsx`, expands `settings/[section]` from `SETTINGS_SECTIONS` in `lib/nav.ts` and `brand/[section]` from `BRAND_SECTIONS` in `lib/brand/sections.ts`. Route groups `(auth)`/`(public)` are dropped from the key. Regenerate after any route change and diff.
