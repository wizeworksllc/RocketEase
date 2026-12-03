# P03 — Priya Raman · Pine & Pixel Studio

**Version:** 1.0
**Author:** Claude (persona round 1)
**Last Updated:** 2026-12-02

**Status:** done (2026-12-02)
**Run:** —
**Customer type:** agency, several client workspaces, a team with approvals

## Account

| Field | Value |
| --- | --- |
| Email | `priya.raman+pt@example.com` |
| Password | `Persona-pass-2026!` |
| Organization | Pine & Pixel Studio |
| Workspaces | Müller Fahrräder GmbH · Café Lumière · Harborview Dental & Orthodontics of Greater Sacramento |
| Team member | `jordan.lee+pt@example.com` (contributor — needs approval) |

## The person

Priya Raman, 41, she/her. Runs a 4-person agency with 9 retainer clients. Reports to
each client monthly; clients approve posts before they go live.

**Technical level.** High. Has used Sprout and Hootsuite; compares everything.

**What she is nervous about.** A client seeing another client's post, or a post going
out before the client approved it.

**What made her look today.** Her Hootsuite renewal is $3,100 and her clients hate the approval emails.

## The business

- Clients pay for 12 posts a month each; approval within 48 h is in the contract.
- **Inconvenient:** one client name is 60+ characters; one has an umlaut; one an accent.

## The deliverable

| Item | What it must have |
| --- | --- |
| Three workspaces | Each with its own channel and brand; the switcher shows all three |
| Approval trail | Jordan drafts → Priya's client approver approves with a due date → publishes |
| Monthly report | Saved, scheduled, share link opens signed out |
| Agency overview | `/agency` shows all three clients honestly |

---

## The run

### Act 1 — Sign up and create three workspaces
**Done when:** all three exist; the long name does not break the switcher or sidebar.

### Act 2 — Invite Jordan as a contributor
**Done when:** Jordan accepts from Mailpit and lands in the right workspace with the right role.

### Act 3 — Jordan drafts, asks for approval with a due date
**Done when:** the request shows on Approvals with its due date; Jordan cannot publish directly.

### Act 4 — Priya approves; the post publishes
**Done when:** the trail shows who approved when; the post publishes.

### Act 5 — The thing that goes wrong: client rejects with a change
**Done when:** a rejected post returns to Jordan with the comment, and a resubmit works.

### Act 6 — Reports and insights
Analytics for Café Lumière → save as report → share link → schedule monthly.
**Done when:** the share link opens signed-out and reads well on desktop and phone.

### Act 7 — Agency overview
**Done when:** `/agency` lists all three with true numbers, missing ones explained.

### Act 8 — Team and roles, audit log
**Done when:** Settings › Team and roles and Audit log show Jordan's invite and the approval.

## What only this persona proves

Several workspaces in one organization, a second user with a narrower role, and approvals.

## Standing checks

**Wrong moves.** Approve the same request twice (two tabs). Remove Jordan while a request is pending. Invite the same email twice.
**Reload and deep link.** Open an approval link signed out → sign in → returns to it.
**Dates.** Due date of today 23:59 vs yesterday; overdue tab.
**Credits and numbers at the edges.** Agency totals = sum of the three workspaces.
**The other side.** The client opens the report share link signed out.
**Without a mouse.** Approve a request by keyboard only.
**Somebody else's data.** As Jordan, open a workspace he was not invited to; as Priya, open P01's workspace id.

## Verification

| | Result |
| --- | --- |
| Acts completed | 8 of 8 |
| Issues filed | 11 — [014](issues/014-invite-words-and-first-landing.md) to [024](issues/024-audit-log-raw-payloads.md) |
| Issues fixed and confirmed | 11 of 11 (the notice-to-a-removed-member part of #023 by code and tests, not a second screen run) |
| **Not checked** | A real network publish (mock channel only); due today 23:59 vs the Overdue tab on screen (one rule, `isOverdue`, unit-tested); PDF reports (no renderer configured here); a client approver role (Priya approved as owner) |

## Run log

- **Act 1** — three workspaces, one with a 52-character name: switcher and agency list truncate cleanly.
- **Act 2** — invited Jordan twice: one pending row, the second email says the first link stopped working. Raw role codes, bare text email, empty sign-up email, owner checklist for a creator → #014.
- **Act 3** — Jordan's policy greys out Publish and Schedule; request saved with a 5 PM due time. An empty post could be sent → #015.
- **Act 4** — Priya approved by keyboard; scheduled 7 PM. Two tabs approving wrote two decisions → #016. Layout and words on Approvals → #017.
- **Act 5** — rejected with a comment; Jordan had no way to find it from Home, and Create did not quote it → #018. Resubmitted; new request pending.
- **Act 6** — Analytics → Save as report → monthly, branded; Run now; share link opened signed out on desktop and 390px → #020. Home/Analytics consistency → #021.
- **Act 7** — /agency: totals equal the three workspaces (0 posts, 0 conversations handled, $0.00 AI); waiting approval hidden, phone broken → #022.
- **Act 8** — removed Jordan with a pending request; one-click remove, ghost notices, broken "T" schedule → #023. Audit log jargon → #024.
- **Standing checks** — signed-out approval link → sign in → back on `approvals?request=…` (query had been dropped; open redirect closed) → #019. Jordan opening Müller and Priya opening Herrera both land on their own Home, no leak. Past due time refused with a toast.
