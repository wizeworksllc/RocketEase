# P02 — Tomás Herrera · Herrera Mobile Detailing

**Version:** 1.0
**Author:** Claude (persona round 1)
**Last Updated:** 2026-12-02

**Status:** done
**Run:** 2026-12-02, local stack (:5101), phone 390 only
**Customer type:** phone-only owner, one channel, no analytics habit — **negative space**

## Account

| Field | Value |
| --- | --- |
| Email | `tomas.herrera+pt@example.com` |
| Password | `Persona-pass-2026!` |
| Organization | Herrera Mobile Detailing |
| Workspace | Herrera Mobile Detailing |
| Workspace id | `ce7ea614-15d2-41b0-ba80-70c9406f0404` |

## The person

Tomás Herrera, 29, he/him. Details cars from a van in Fresno, 4–6 jobs a day.
Every task happens on a phone between jobs, one thumb, often in sun glare.

**Technical level.** Fluent on his phone; has never opened a laptop for work.

**What he is nervous about.** A screen that needs a laptop. If a button is off the
edge or behind a hover, he gives up.

**What made him look today.** He wants before/after photos posted without stopping work.

## The business

- One network only, organic only, no team, no ads.
- Prices: interior $129.99, full detail $249.50, ceramic coat $899.00.
- **Inconvenient:** he does not use the headline features (analytics, campaigns,
  approvals) — every screen must still make sense when those are empty.

## The data

- Post: `Before ➜ after: 2019 Tacoma, 3 kids & a golden retriever later. Full detail $249.50 — book at herreradetailing.example.com or +1 559-555-0199.`
- Long caption: a 6-line "what's included" list that wraps hard at 360px.
- Hashtag set: `#fresnodetailing #cardetailing #ceramiccoating`.

## The deliverable

| Item | What it must have |
| --- | --- |
| Post from the phone | Text + a photo, published from 390px without a laptop |
| Quick create | `/create/quick` used end to end |
| Link in bio | `/l/<slug>` live with booking link and phone number |
| Empty states | Analytics, Campaigns, Approvals, Inbox each say what to do |

---

## The run

### Act 1 — Sign up on the phone (390px)
**Done when:** sign up and onboarding finish with no sideways scroll.

### Act 2 — Connect his one account on the phone
**Done when:** the channel is connected without zooming.

### Act 3 — Post a before/after with a photo, from the phone
**Done when:** the post is published with the photo attached, without leaving the composer to upload.

### Act 4 — Save a hashtag set and reuse it
**Done when:** the set is inserted into a second post in one tap.

### Act 5 — Link in bio
Brand › Link in bio. **Done when:** the public page opens on the phone and the booking link works.

### Act 6 — Walk the screens he does not use
Analytics, Campaigns, Approvals, Inbox, Grid with almost no data.
**Done when:** each says plainly what it is for and what to do next; nothing looks broken.

### Act 7 — The thing that goes wrong: wrong photo
He attached the wrong car. **Done when:** he swaps the photo on a scheduled post from the phone.

### Act 8 — Mobile navigation
Bottom nav: Home, Calendar, Create, Inbox, More. **Done when:** every sidebar item is reachable from More.

## What only this persona proves

Every core job on a 390px phone, and the product with its headline features unused.

## Standing checks

**Wrong moves.** Upload a PDF as the photo. Tap Publish twice. Back button mid-onboarding.
**Reload and deep link.** Reload `/create/quick` mid-draft.
**Dates.** Schedule at 23:59 tonight.
**Credits and numbers at the edges.** Prices with cents survive into the post text.
**The other side.** A stranger opens his link-in-bio page and taps "Book".
**Without a mouse.** Not applicable on phone; check tap targets ≥ 44px instead.
**Somebody else's data.** Open P01's post id under his workspace.

## Verification

| | Result |
| --- | --- |
| Acts completed | 8 of 8 |
| Issues filed | 4 — [010](issues/010-phone-cards-wider-than-the-phone.md) to [013](issues/013-empty-screens-for-a-solo-owner.md) |
| Issues fixed and confirmed | 4 of 4 |
| **Not checked** | Back button mid-onboarding; a real phone's photo picker (files set by the harness); sun-glare contrast; tap-to-call on a real device (`tel:` redirect checked in code, not dialled) |

## Run log

- **Act 1** — signed up at 390px, no sideways scroll; time zone picked from the phone; workspace name followed the business name. Skip/Exit links were 20px → #013.
- **Act 2** — connected Demo network › Demo Brand, unticked the outlet. Initials "D(" and an overflowing Read-only reason → #013.
- **Act 3** — first post from onboarding into Create, Tacoma photo attached, Publish now double-tapped: one job, one publication, "$249.50" intact. A PDF hung on "Processing…"; draft titled "Edit post" → #012.
- **Act 4** — saved "Fresno detailing" from inside Create (new), inserted into a second post in one tap → #012.
- **Act 5** — Link in bio: address lost on blur, no phone reorder, phone number refused → #011, fixed. Stranger opened `/l/herrera-mobile-detailing`, tapped Book: click recorded, redirected.
- **Act 6** — Home/Inbox wider than the phone, Campaigns clipped, Approvals noisy → #010, #013.
- **Act 7** — swapped civic.jpg for tacoma.jpg on the post scheduled for Dec 4 11:59 PM: photo changed, old job canceled, one queued.
- **Act 8** — every sidebar item reachable from More (none missing); Sign out in the drawer.
- **Standing checks** — reload mid-Quick-create kept text and step; scheduled 23:59 tonight on the right day; Nia's post id → 404 in his shell; Nia's workspace → back to his Home.
