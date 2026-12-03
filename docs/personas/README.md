# RocketEase — persona round 1

Four real customers, set up from nothing on a local stack and operated until their
job works or breaks. Defects are fixed inside the run and re-proved on the screen.
The rules are in [RULEBOOK.md](RULEBOOK.md); screen scores in [rating.md](rating.md);
defects in `issues/` (`ls issues/` is the index).

## Roster

| # | Persona | Axis it covers | Nothing else covers this |
| --- | --- | --- | --- |
| P01 | Nia Okafor · Nia's Bakehouse | Solo business, desktop, organic | **The spine, deeply** — first door to first insight |
| P02 | Tomás Herrera · Herrera Mobile Detailing | Phone-only, one channel | **Negative space** — every job at 390px; headline features unused |
| P03 | Priya Raman · Pine & Pixel Studio | Agency, 3 workspaces, a team | Workspaces, a narrower role, approvals, reports, agency view |
| P04 | Hana Sato · Lumen Yoga Studio | AI media + insights | **Conditions** — credits at the cap, password reset, 2FA |

## Run order

P01 → P02 → P03 → P04. P01 pays for the spine; P02 early because a phone-only
owner breaks layouts every later run would otherwise step over.

## Where it runs

Local, not production: http://localhost:5101 (this worktree), private database
`rocketease_pt`, mock social network, mock AI media (no spend). Fixes ship through a PR.

## Coverage this roster does NOT have

- **Real networks.** Only the demo network connects locally; its profile names are fixed
  ("Demo Brand"). Real Meta/LinkedIn behaviour is covered by docs/testing round 1.
- **Real AI text and media.** AI drafting is not configured locally; media uses the mock.
- **Real payments.** Billing is looked at, never charged.
- **Dark mode.** The product has one light theme; only the sidebar is dark.
- **Load.** This is correctness and ease, not a benchmark.
