# P01 — Nia Okafor · Nia's Bakehouse

**Version:** 1.0
**Author:** Claude (persona round 1)
**Last Updated:** 2026-12-02

**Status:** done
**Run:** 2026-12-02, local stack (:5101, `rocketease_pt`), desktop 1440 + phone 390
**Customer type:** solo local business, desktop, organic only — **the deep spine**

## Account

| Field | Value |
| --- | --- |
| Email | `nia.okafor+pt@example.com` |
| Password | `Persona-pass-2026!` |
| Organization | Nia's Bakehouse |
| Workspace | Nia's Bakehouse |
| Workspace id | — |
| URL | — |

## The person

Nia Okafor, 38, she/her. Ran a farmers'-market stall for six years, opened a shop
in Oakland two years ago. Sells about 1,400 loaves and 600 pastries a week.

**Technical level.** Uses Instagram on her phone daily, Square for the till. Has
never used a scheduler. "Workspace" and "variant" mean nothing to her.

**What she is nervous about.** Posting the wrong day — a "Saturday croissant drop"
post that goes out Sunday sends people to a sold-out counter.

**What made her look today.** A friend said she could plan a whole week of posts
in one sitting on a Sunday night.

## The business

**Nia's Bakehouse** — sourdough and laminated pastry, 4318 Telegraph Ave, Oakland.

- Bakes 6 days a week; closed Mondays.
- Weekly "croissant drop" Saturdays at 08:00, sells out by 10:30.
- **Inconvenient:** her holiday hours change every year, and a post planned in
  November for 24 December must not go out if she changes the hours.

## Why she is here today

1. "I want to plan the whole week on Sunday night and forget about it."
2. "I want to see which posts actually bring people in."
3. "I don't want to learn a new app. If it takes more than ten minutes, I'm out."

## Onboarding answers

| Question | Answer |
| --- | --- |
| Organization name | `Nia's Bakehouse` |
| Workspace name | `Nia's Bakehouse` |
| Goals | Grow awareness, drive visits (record which options exist) |

## The data

### Posts

| # | Text | When |
| --- | --- | --- |
| 1 | `Saturday croissant drop 🥐 — 08:00 sharp, 240 pieces, almond & pain au chocolat. Last week we sold out by 10:12.` | next Saturday 06:00 |
| 2 | `Holiday hours: Dec 24 07:00–14:00 · Dec 25–26 closed · Dec 31 07:00–15:00. Pre-orders close Dec 20 at 23:59.` | Dec 20 18:30 |
| 3 | `Meet Tomás, our new night baker. He's from Oaxaca and his pan de muerto is coming back in October — ask him about it.` | publish now |
| 4 | A 5-line caption about sourdough starter feeding (wraps at 360px) | draft |

### Brand

- Voice: warm, plain, short sentences. Never says "artisanal" or "curated".
- Banned words: `artisanal`, `curated`.
- Website: `https://niasbakehouse.example.com`. Phone `+1 510-555-0143`.

---

## The deliverable

| Item | What it must have |
| --- | --- |
| Brand kit | Identity + Voice filled; banned words enforced on a post |
| Published post | Post 3 live on the demo channel, receipt readable |
| Scheduled week | Posts 1 and 2 on Calendar on the right day and hour |
| Analytics | Overview that reads true after the channel syncs; no empty bands, no overflow |
| Inbox | One comment answered |

**Working end to end:** a week of posts planned in one sitting, one live.

---

## The run

### Act 1 — Find the door and sign up
Starts at the first door. Signs up with her email, names the organization.
**Done when:** she lands somewhere that tells her the next step.

### Act 2 — Onboarding
Workspace and goals. **Done when:** Home shows a checklist driven by real state.

### Act 3 — Connect her account
Connected accounts → demo network → pick "Demo Brand". **Done when:** the channel
shows as healthy on Connected accounts and is choosable in Create.

### Act 4 — Brand basics
Brand → Identity and Voice; add the banned words. **Done when:** a draft with
"artisanal" is refused in words she understands.

### Act 5 — Publish one post now (post 3)
Create → text → channel → publish. Count clicks. **Done when:** Posts shows it
published with a readable receipt, in under 10 clicks.

### Act 6 — Plan the week (posts 1, 2, 4)
Schedule 1 and 2 at the boundary times; save 4 as a draft. **Done when:** Calendar
shows them on the right days at the right times in her time zone.

### Act 7 — The thing that goes wrong: she changes the holiday hours
Opens post 2 again, edits the hours, moves it a day earlier. **Done when:** the
edit and the move both stick; nothing duplicates.

### Act 8 — Look at what worked (insights)
Analytics after a sync. **Done when:** every card is full, readable, true; missing
numbers say why; she can name her best post.

### Act 9 — Answer a comment
Inbox → reply. **Done when:** reply shows as sent.

---

## What only this persona proves

The spine from first door to first insight, verified deeply on desktop.

## Standing checks

**Wrong moves.** Double-click Publish on post 3. Leave Create with an unsaved edit.
Paste 5,000 characters into the caption.

**Reload and deep link.** F5 on Create with a draft open; open the post's address
in a new tab.

**Dates.** Dec 20 23:59 pre-order cutoff; Saturday 06:00; machine time zone noted.

**Credits and numbers at the edges.** Engagement rate on Analytics vs its own
definition and the raw counts.

**The other side.** The published post is findable from Posts and Grid.

**Without a mouse.** Schedule post 1 by keyboard only.

**Somebody else's data.** Deep-link P03's workspace id; search Posts for "Pine".

---

## Verification

| | Result |
| --- | --- |
| Acts completed | 9 of 9 |
| Issues filed | 9 — [001](issues/001-reopened-draft-posts-on-the-wrong-day.md) to [009](issues/009-dead-end-404-and-no-skip-link.md) |
| Issues fixed and confirmed | 9 of 9 |
| Issues blocked, and on what | none |
| Screens scored | 15 (see [rating.md](rating.md)) |
| **Not checked** | Real networks (demo network only); AI drafting (not configured locally); Google sign-in (origin not allowed locally); month view and Grid at 390 |

## Run log

- **Act 1** — signed up from `/signup`. Terms link bounced to login and lost the form → #005, fixed.
- **Act 2** — onboarding: workspace type and UTC copy confused; goals promised tailoring → #005, fixed.
- **Act 3** — connected Demo network › Demo Brand. Works; the select step opens inside the full app shell (scored, not filed).
- **Act 4** — Brand identity and voice saved ("Identity saved.", "Voice saved."). Banned word "artisanal" refused at schedule time with the Brand › Voice pointer.
- **Act 5** — Publish now, double-clicked: one `publish_job`, one `remote_publication`. Holds.
- **Act 6** — reopened draft scheduled on a day she never chose (Wed 5:45 PM instead of Sat 6:00 AM) → **#001 blocker**, fixed and re-proved. Post page codes → #002. Calendar clipped Sunday, no titles → #003.
- **Act 7** — edited Dec 24 hours 14:00 → 13:00 and moved the post Dec 20 → Dec 19 from Edit post. Both stuck; old job `canceled`, one `queued`.
- **Act 8** — Analytics: the user's screenshot reproduced exactly → #004, rebuilt and re-proved at 1440 and 390. Best post: "Meet Tomás…" (748 engagements). Home false copy and a campaigns card that never loaded → #008.
- **Act 9** — replied to Sarah; "Sending…" never turned to "Sent" without a reload → #007, fixed (Mike Chen: Sent at 6 s).
- **Standing checks** — isolation: another bakery's workspace, post, conversation and draft ids all refused (redirect or 404, no leak); bare 404 page and no skip link → #009. 5,000-character paste: counter "5,000 / 2,200", schedule refused with the reason (numbers now comma-formatted). Keyboard: every stop has a ring.
