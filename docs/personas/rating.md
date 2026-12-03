# RocketEase — screen ratings

**Version:** 1.0
**Author:** Claude (persona round 1)
**Last Updated:** 2026-12-03

Every screen in RocketEase, scored on **Design** and **Ease** as the personas open
them. How and when to score is RULE #6 in [RULEBOOK.md](RULEBOOK.md); this file is
where the numbers live.

**Scored so far: 74 of 74 screens.** The last four, and the new stop page, were reached on 2026-12-03 (#044–#049). Hard cases the same day: a 40 MB logo (#050), closing the window while a video is made (finished, nothing made twice), a custom range across a month end (totals match the database), real fal clip lengths (each clip ends 0.05 s after the speech, so no word is cut). Listening with real results: run on Threads in production (#051); Bluesky and YouTube not run live yet. Update that line as rows fill in —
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
| / | `/` | 9 | 9 | Sends signed-out visitors to sign in; nothing else to judge | P04 |
| /agency | `/agency` | 5 → 9 | 6 → 9 | Economics table scrolls sideways on a phone (by design, 11 money columns); #022 | P03 |
| /capabilities | `/capabilities` | 4 → 9 | 5 → 8 | Page 1,385px wide on phones; last column cut; stretched cards #043. Phone table still scrolls sideways (by design) | P04 |
| /login | `/login` | 8 | 8 | Links padded to 24px; social buttons same caveat | P01 |
| /login/2fa | `/login/2fa` | 9 | 9 | Backup-code switch now a 36px target; same error box as Sign in; #049 | P02 |
| /reset-password | `/reset-password` | 9 | 9 | New page; uses the shared auth shell; #032 | P04 |
| /onboarding | `/onboarding` | 7 | 7 | Connect step drops into the full app shell for account select | P01 |
| /onboarding/goals | `/onboarding/goals` | 8 | 7 → 8 | Copy no longer promises tailoring; #005 | P01 |
| /onboarding/workspace | `/onboarding/workspace` | 7 → 8 | 6 → 8 | Agency choice hidden until asked; #005 | P01 |
| /signup | `/signup` | 8 | 8 | Google button errors on an unlisted local origin (environment); #005 | P01 |

### Workspace — 35 screens

| Screen | Key | Design | Ease | Gap to 10 | Persona |
| --- | --- | --- | --- | --- | --- |
| accounts | `/app/[workspaceId]/accounts` | 6 → 9 | 7 → 9 | List card stretched to the rail; phone tabs cut at "Ad…" #040 #041 | P04 |
| accounts/connect/[provider] | `/app/[workspaceId]/accounts/connect/[provider]` | 9 | 9 | Help link was 19px tall #043; Bluesky sign-in not run with a real password | P04 |
| accounts/select/[connectionId] | `/app/[workspaceId]/accounts/select/[connectionId]` | 6 → 8 | 7 → 8 | Format chips are lowercase jargon (text, carousel); #013 | P02 |
| analytics | `/app/[workspaceId]/analytics` | 3 → 8 | 5 → 8 | With one post, Top posts is mostly empty; no earlier period to compare; #004 | P01 |
| analytics/listening | `/app/[workspaceId]/analytics/listening` | 6 → 8 | 6 → 8 | Real Threads query run in production 2026-12-03: own posts now left out, and Threads states it waits on Meta's approval of public search #051. Bluesky and YouTube still not run live; #030 | P04 |
| analytics/recommendations | `/app/[workspaceId]/analytics/recommendations` | 6 → 9 | 6 → 8 | Empty for any workspace under 8 posts; the rule is stated but nothing to do today beyond Create; #030 | P04 |
| approvals | `/app/[workspaceId]/approvals` | 7 → 9 | 8 → 9 | Comments from the rejected version still show on the new one, unlabelled; #016 #017 #023 | P03 |
| brand | `/app/[workspaceId]/brand` | 8 | 8 | Palette card leaves space under the swatches | P04 |
| brand/end-card | `/app/[workspaceId]/brand/end-card` | 8 | 8 | Long on a phone; the preview comes after the form | P04 |
| brand/links | `/app/[workspaceId]/brand/links` | 7 → 8 | 4 → 8 | Header card stays light on a phone with no logo; #011 | P02 |
| calendar | `/app/[workspaceId]/calendar` | 6 → 8 | 6 → 8 | Week shows 6 AM–9 PM by default; earlier posts widen it; #003 | P01 |
| campaigns | `/app/[workspaceId]/campaigns` | 5 → 8 | 6 → 8 | The table scrolls sideways on a phone once rows exist; #010 | P02 |
| campaigns/[campaignId] | `/app/[workspaceId]/campaigns/[campaignId]` | 5 → 9 | 5 → 9 | Performance is empty until posts go live; nothing says when the first number arrives; #029 | P04 |
| content | `/app/[workspaceId]/content` | 5 → 9 | 5 → 9 | Grid only, no list view; Saved templates card is text until a template exists; #028 #034 | P04 |
| create | `/app/[workspaceId]/create` | 7 → 8 | 5 → 8 | "Add to queue (soon)" is a disabled option on screen; #001 | P01 |
| create/generate | `/app/[workspaceId]/create/generate` | 6 → 8 | 5 → 8 | Said "deployment… text model", sent pictures to Media #041; still a dead end without AI writing | P04 |
| create/make | `/app/[workspaceId]/create/make` | 6 → 9 | 6 → 9 | Picture result is one size; no way to make two sizes in one go; #025 #026 | P04 |
| create/make/faces | `/app/[workspaceId]/create/make/faces` | 8 | 8 | "Make a portrait" is grey until a description is typed, with no line saying so | P04 |
| create/make/talking | `/app/[workspaceId]/create/make/talking` | 8 | 8 | Long on a phone; "Add a face" tile has empty space by design | P04 |
| create/make/talking/[ugcId] | `/app/[workspaceId]/create/make/talking/[ugcId]` | 6 → 9 | 6 → 8 | Mock estimate exceeds the charge (fixed 2 s clips); Write it not checked without a text model; #027 #031 | P04 |
| create/plan/[contentItemId] | `/app/[workspaceId]/create/plan/[contentItemId]` | 6 → 8 | 6 → 8 | Audio promise with no screen; phone accept note one word wide #042 | P04 |
| create/quick | `/app/[workspaceId]/create/quick` | 7 → 8 | 6 → 8 | Wizard vs. the one-page mobile mockup; #012 | P02 |
| create/ugc | `/app/[workspaceId]/create/ugc` | 7 → 8 | 7 → 8 | Dates were UTC ISO #041; an empty draft still lists as "Video · date" | P04 |
| create/ugc/[ugcId] | `/app/[workspaceId]/create/ugc/[ugcId]` | 8 | 9 | Video shows a black first frame until played | P04 |
| create/ugc/presenters | `/app/[workspaceId]/create/ugc/presenters` | 9 | 8 | "Make a portrait" grey with no reason shown | P04 |
| grid | `/app/[workspaceId]/grid` | 8 | 8 | Only checked with one live post | P02 |
| home | `/app/[workspaceId]/home` | 8 → 9 | 8 → 9 | Waiting on you shows 5 rows max with no 'view all'; #018 #021 | P03 |
| inbox | `/app/[workspaceId]/inbox` | 5 → 8 | 6 → 8 | Local Demo tools are small (local only); #007 #010 | P02 |
| inbox/[conversationId] | `/app/[workspaceId]/inbox/[conversationId]` | 7 → 8 | 6 → 8 | Snooze is text-only next to a bordered Resolve; #007 | P01 |
| notifications | `/app/[workspaceId]/notifications` | 8 | 8 | Only the empty state seen; a busy list not checked | P04 |
| posts | `/app/[workspaceId]/posts` | 8 | 8 | Title/text dedupe done; thumbnails only when media exists | P01 |
| posts/[postId] | `/app/[workspaceId]/posts/[postId]` | 6 → 8 | 6 → 8 | Receipt copy is dense for a first-time owner; #002 | P01 |
| reports | `/app/[workspaceId]/reports` | 6 → 9 | 6 → 9 | Branded document is HTML, not PDF, until a renderer is configured; #020 | P03 |
| reports/[reportId] | `/app/[workspaceId]/reports/[reportId]` | 9 | 8 | Branded document now turns Client-facing on #046; format, schedule and recipients still one long form | P04 |
| team | `/app/[workspaceId]/team` | 8 → 9 | 7 → 9 | Role help line sits under the form, away from the role picker; #014 #023 | P03 |

### Settings — 15 screens

| Screen | Key | Design | Ease | Gap to 10 | Persona |
| --- | --- | --- | --- | --- | --- |
| Settings › General | `/app/[workspaceId]/settings/general` | 7 → 9 | 5 → 9 | Goals › Change used to leave Settings for onboarding #041 | P04 |
| Settings › Team and roles | `/app/[workspaceId]/settings/team` | 8 | 8 | Only a link to Team plus policies; two places to look for roles | P03 |
| Settings › Notifications | `/app/[workspaceId]/settings/notifications` | 4 → 9 | 4 → 9 | Phone: descriptions one word wide #040 | P04 |
| Settings › Inbox | `/app/[workspaceId]/settings/inbox` | 8 → 9 | 8 → 9 | Saved replies drew an empty table #042 | P04 |
| Settings › Automations | `/app/[workspaceId]/settings/automations` | 7 → 9 | 8 → 9 | Empty table on phones #042; rule editor not opened | P04 |
| Settings › Recycling | `/app/[workspaceId]/settings/recycling` | 8 → 9 | 8 | Empty state style #042; a rule not created | P04 |
| Settings › Hashtag sets | `/app/[workspaceId]/settings/hashtags` | 8 → 9 | 8 | Empty state style #042; a set not created | P04 |
| Settings › Tracking | `/app/[workspaceId]/settings/tracking` | 8 | 8 | Three source cards; GA4 connect not run (no credentials) | P04 |
| Settings › Rights and authorisations | `/app/[workspaceId]/settings/rights` | 8 → 9 | 8 → 9 | Said "in Content" #042 | P04 |
| Settings › Connected accounts | `/app/[workspaceId]/settings/accounts` | 3 → 8 | 2 → 8 | Was a stub; now points to the real page #042 | P04 |
| Settings › API keys | `/app/[workspaceId]/settings/api` | 8 → 9 | 8 | Empty table #042; key not minted | P04 |
| Settings › Billing | `/app/[workspaceId]/settings/billing` | 7 → 8 | 8 | Solid blue notice #042; Stripe not configured locally | P04 |
| Settings › Security | `/app/[workspaceId]/settings/security` | 8 → 9 | 8 → 9 | Backup codes are shown once with no copy or download button; #033 | P04 |
| Settings › Single sign-on | `/app/[workspaceId]/settings/sso` | 8 | 8 | SCIM wording is technical by need; no IdP to test | P04 |
| Settings › Audit log | `/app/[workspaceId]/settings/audit` | 6 → 9 | 7 → 9 | Target ids still shown as 8-character codes; #024 | P03 |

### Brand — 8 screens

| Screen | Key | Design | Ease | Gap to 10 | Persona |
| --- | --- | --- | --- | --- | --- |
| Brand › Identity | `/app/[workspaceId]/brand/identity` | 8 | 8 | Fields at page size; banned-word lint proved | P01 |
| Brand › Voice | `/app/[workspaceId]/brand/voice` | 8 → 9 | 8 → 9 | Intro repeated the page description #039 (P01 found it) | P04 |
| Brand › Visual identity | `/app/[workspaceId]/brand/visual` | 8 → 9 | 8 | Logos heading touched the intro #042 | P04 |
| Brand › Messaging | `/app/[workspaceId]/brand/messaging` | 8 | 8 | Five empty boxes before any example | P04 |
| Brand › Audiences | `/app/[workspaceId]/brand/audiences` | 7 → 9 | 7 → 9 | Intro said twice #042 | P04 |
| Brand › Rules | `/app/[workspaceId]/brand/rules` | 8 | 8 | Long form; lint proved by P01 | P04 |
| Brand › Assets | `/app/[workspaceId]/brand/assets` | 8 → 9 | 8 → 9 | Said "library" #041 | P04 |
| Brand › Channel presence | `/app/[workspaceId]/brand/channels` | 8 | 6 → 9 | Handle typed though the account knew it #042 | P04 |

### Shared and public links — 6 screens

| Screen | Key | Design | Ease | Gap to 10 | Persona |
| --- | --- | --- | --- | --- | --- |
| /data-deletion/[code] | `/data-deletion/[code]` | 9 | 9 | Network name, wrapped code, app date style #048; support email is an inline 19px link | P04 |
| /invite/[token] | `/invite/[token]` | 8 | 7 → 9 | Nothing says what the role can do before accepting; #014 | P03 |
| /l/[slug] | `/l/[slug]` | 9 | 9 | Two buttons, no colour; checked with Herrera's page | P04 |
| /r/[token] | `/r/[token]` | 5 → 9 | 6 → 9 | Fixed-height frame: the report scrolls inside one screen; #020 | P03 |
| /r/confirm/[token] | `/r/confirm/[token]` | 9 | 9 | Asks before confirming; second visit says confirmed #044; stop page /r/stop added #045 | P04 |
| /r/stop/[token] | `/r/stop/[token]` | 9 | 9 | New page: asks before stopping; owner sees Unsubscribed #045 | P04 |

---

## How this list was built

`node gen-rating.mjs` walks `apps/platform/app/**/page.tsx`, expands `settings/[section]` from `SETTINGS_SECTIONS` in `lib/nav.ts` and `brand/[section]` from `BRAND_SECTIONS` in `lib/brand/sections.ts`. Route groups `(auth)`/`(public)` are dropped from the key. Regenerate after any route change and diff.
