# Rulebook — RocketEase persona testing

**Version:** 1.0
**Author:** Claude (persona round 1)
**Last Updated:** 2026-12-02

Binding for anything under `docs/personas/`. Where it is silent, the repo's root
`CLAUDE.md` applies.

This folder is not documentation about testing. It **is** the test: 4 real
customers, each with a person behind them, each set up from nothing and
operated until their job works or breaks. A persona file is both the **script** and
the **log** — you read it to know what to do, and you write to it as you do it.

---

## RULE #1 — judge it as the customer, not as an engineer

**Drive the screen.** Click it, type into it, read what comes back, and decide what
a person would do next. Every real defect this project has produced was found by
opening a page or querying the data, and every one of them passed typecheck, lint
and build first.

**Never `fetch()` an endpoint to prove a feature works.** A green API response says
nothing about whether anyone can reach it. API tools and database access are for
**verifying what the UI wrote** — never for doing the work the UI was supposed to
do. If a screen cannot create the thing, that is the finding; creating it through
the API and carrying on erases it.

**The verdict is theirs, not the code's.** A run does not ask "is this implemented
correctly" — it asks **could Nia finish this job, and would they come back
tomorrow?** Those come apart constantly, and where they do, theirs wins:

| Technically | But as the customer | Verdict |
| --- | --- | --- |
| works | they could not find it, or did not know it was there | broken |
| works | it took nine taps and two screens they did not understand | broken |
| works | the word on the button is not a word they use | broken |
| works | it told them nothing happened, and something did | broken |
| an edge case | it is Tuesday and they do this every Tuesday | major |

So write findings in their terms. **"Nia could not tell whether it saved"**
is the finding; "the mutation resolves before the toast fires" is the cause, and it
belongs further down the same file. An issue whose title only a developer can read
has recorded the symptom from the wrong end.

Three things a customer never does, so you must not do them either:

- **Read the source to find out whether something works.** Look at the screen. Read
  code only once you are fixing what the screen already proved.
- **Know what the software is called underneath.** If you needed the module name to
  navigate, that is a finding.
- **Try again in a different way because the first way failed.** The first way
  failing IS the result. Record it, then try the second way as a separate note.

The tell that you have drifted: you are reading JSON instead of a screen, or you
are pleased that something works when you could not have found it.

## RULE #2 — real data, never placeholder data

The names, prices, addresses and numbers in each persona file **are the test data**.
Type them as written. No `Test Product 1`, no lorem, no `a@b.com`, no `123`.

Placeholder data hides exactly the defects real data finds: an apostrophe in
`Nia's`, an accent in `Tomás`, a 68-character name, a price with cents, a phone
number with a `+`, a description that wraps to five lines at 360px, a list long
enough to page. A persona whose data is three rows called Test has not tested a
list.

Where a file says "at least N", N is a floor, not a target.

## RULE #3 — file it, fix it, then prove the fix from the same screen

**Stop and fix.** A defect is not logged and left; it is repaired the moment it is
found, and then the step that found it is **done again as the persona** to confirm
the repair. Five beats, in this order, every time:

1. **File** the issue in [issues/](issues/) — before the fix, so a defect that
   turns out to be two defects does not lose one of them.
2. **Fix** it properly, at the single point of change. Not a call-site patch — a
   call-site patch is a deferred fix everyone else pays interest on.
3. **Re-run the exact step**, as the persona, on the screen, with the same data.
   Not a typecheck, not a unit test, not a `fetch`.
4. **Record the confirmation** in the issue: `Status: fixed`, `Fixed:` stamped, and
   one line on how it was proved — the screen, the data, what you saw.
5. **Re-score the screen** in [rating.md](rating.md) if the fix moved it, keeping
   both numbers (`5 → 8`).

Then continue the act. A run is a sequence of repairs, not a survey.

**Why this and not "log it and keep going":** a defect list written on Tuesday gets
fixed in a batch on Friday by somebody re-deriving what the sentence meant, and the
fix never gets driven through the screen that found it. The confirmation is the
part that keeps getting skipped, so it is a numbered beat.

**When a fix genuinely cannot be made now**, say so explicitly in the issue and
keep going — this is the exception, not the escape hatch. It applies to exactly
these:

| Situation | Do |
| --- | --- |
| Needs a schema migration | Generate the file with `pnpm db:generate`; CI and the in-cluster Job apply it. Locally it may be applied to the private test DB `rocketease_pt` only · `Status: open`, `Blocked on: pipeline` |
| Needs a product decision that is Brandon's | `Status: open`, `Blocked on: decision`, state the options |
| The fix is larger than the surface under test | `Status: open`, `Blocked on: scope`, say what it would take |
| Fixing it needs the dev server restarted | Note it, ask Brandon, carry on elsewhere |

Anything not in that table gets fixed now. A bad experience is never parked as
somebody else's call because it is awkward.

**Design failures are defects and are fixed the same way.** RocketEase is monochrome: black, white, grey structure; colour only from social networks. Status is icon + label, never colour alone. No arbitrary Tailwind values. A card whose content leaves a large empty band, text that spills out of its card, a chart that does not fill its panel, buttons or borders that differ from the same control elsewhere — all are `design` defects and are fixed in the run.
File, fix, look again. `Severity: design`.

**Copy that is FALSE is not a copy defect, it is a major one.** Any sentence
promising something this product does not do, naming a thing it does not have, or
pointing at a screen it does not include, is wrong rather than off-voice.

## RULE #4 — never present absence as measurement

If you did not check something, write **"not checked"**. Not "fine", not
"presumably works", not silence. A run that reports nine of eleven acts and does
not say which two are missing reads as a clean run, and that is worse than an
obviously partial one.

The same applies inside a run: a count that would not load is unknown, not zero.

## RULE #5 — the spine is verified once, then trusted

Every persona walks the same first stretch: rocketease.com → Sign up → create organization → workspace → goals → Home checklist → Connected accounts. **P01 is the deep baseline**
and verifies it properly, act by act, in the data.

The rest walk it at speed and report spine behaviour only where it **differs** — a
different starter, a different pack, a different default. Their value is their own
surface, not another re-verification of signup. If the spine breaks for one persona
and not another, that difference IS the finding.

## RULE #6 — every screen gets a design score and an ease score

Working is the floor, not the result. **Rate every screen you open**, on two axes,
in [rating.md](rating.md):

| Axis | The question |
| --- | --- |
| **Design** | Is it on-system and well-composed? Real components and tokens, real color doing real work, hierarchy from scale and weight, holds at 360px, states (waiting / empty / error) all present and right |
| **Ease** | Could this person do the job without help? Findable, one home per concern, the right data already on screen, no dead ends, words they use, an obvious next step, and reachable by keyboard and thumb |

**The two come apart, and both are reported.** A beautiful screen nobody can
operate is not an 8, and a plain screen that gets the job done in two taps is not a
4. When a single number is wanted, quote the lower one.

**A screen is not scored until you have seen it in the one light theme (the black sidebar is the only dark surface; there is no user dark mode) and at 360px.** Not
once per run, per screen. A score taken in one theme at one width is a guess about
the other three.

| Score | Means |
| --- | --- |
| 9–10 | Nothing to fix. 10 is rare and needs a reason written down |
| 7–8 | Right, with named nits |
| 5–6 | Works; they needed a second look or a second attempt |
| 3–4 | They got there by persistence, or it looks unfinished |
| 1–2 | They would stop, ask somebody, or leave |

**The score is not the point — the deductions are.** Every row carries a **gap to
10**: the specific thing that would raise it. That column is the worklist, and
anything in it that is a real defect becomes an issue and gets fixed under RULE #3
rather than sitting in a table as a number.

**Re-score after a fix**, keeping both values (`5 → 8`), so the file shows movement
rather than a final opinion. Screens no persona reached stay `—`; an unrated screen
is unrated, never assumed fine (RULE #4).

## RULE #7 — the 4 are neighbours, and fixes travel

RocketEase is multi-tenant: Organization → Workspace. Every persona is its own organization, and the agency persona has several workspaces, so isolation is checked across organizations AND across workspaces of one organization.

### Every persona tries to see somebody else's data

Once per run, deliberately:

- **Search** for something only another customer has — a rival's name,
  another person's surname, a distinctive word
- **Deep-link a record id** belonging to another account into the address bar
- **Switch account**, if the product offers it, and confirm the whole identity
  swaps — name, branding, data, settings — not just the header

The expected result is nothing: not found, or refused. **A leak here is a `blocker`
and stops the run** — it is the one defect class where continuing to test is the
wrong thing to do.

### A fix made in one run must not break an earlier one

This is the cost of fixing inside the run (RULE #3). After repairing anything in
the **shared spine or a shared screen**, reopen the earliest persona it could touch
and do one real job there.

Record it on the issue as a second confirmation line. A P06 fix that quietly breaks
P01's core flow is otherwise found by nobody, because nobody goes back.

## RULE #8 — the working social presence is the deliverable, not a step in the run

**Each persona ends with a real, complete, working working social presence.** Not a
demonstration, not the template with the words changed, not "four screens and
done". Something a stranger could use without ever knowing it was a test.

Each persona file carries **its own inventory** under "The deliverable". That
list is the definition of done: if an item on it is missing, stock, or still
wearing template copy, the run is not finished. Enumerate before you start;
re-check before you say done.

### What "fully featured" means, on every one of the 4

A brand kit filled in this business's voice; at least one published post and one scheduled post on a connected (mock) channel, visible on Calendar, Posts and Grid; an analytics view that reads true for the data that exists and says why for what does not; and the persona-specific pieces (a report, a link-in-bio page, a made video, an approval trail).

### The 4 must not be one working social presence 4 times

Different structures, different looks, different feature mixes. 4 that are the
same template with swapped nouns have tested one path 4 times and told you
nothing.

---

## Standing checks — every run, every persona

These are not acts. They are the things a real person does that the scripted acts
do not, and each persona file names its own concrete instance of each.

**Wrong moves.** Real people make mistakes, and mistakes are where data loss and
wrong money live: delete something other records point at, import the same file
twice, double-click the submit button, press Back after submitting, refund the same
line twice, edit a document after it has been sent. **At least three per run**,
named in the persona file.

**Reload, deep link, restore.** Press F5 on an open screen. Copy the address bar
and open it in a new window. Open a deep link while signed out. A screen you cannot
link to is a screen nobody can be sent to.

**Time and dates.** Check the boundary, not the middle: a time late in the day, a
month end, a due date computed from terms, something 40 days overdue, an expiry at
hour 0 and hour 1. Say which timezone the machine is in when you record the result.

**Credits and numbers at the edges.** Not the happy total — the composition. RocketEase bills AI in credits and shows metrics everywhere. Compute by hand first: credits charged for a job against the rate shown before it ran; a percentage change against two known periods; an engagement rate against its own definition; a total across channels against the per-channel rows. A missing number must never read as 0.
Compute it by hand first, then look. Where they disagree, the software is wrong.

**The other side of the transaction.** Every run ends as the person on the receiving
end, not the operator. Can they get back to what they did? A product where somebody
can transact once and never see it again is broken in a way every operator-side
script would pass.

**Without a mouse.** One full job per run driven by keyboard alone, with the focus
ring visible the whole way. And with thumbs: tap targets, reach, and whether
anything needs hover to be discoverable.

## What every run records

Clicks from intent to done for the core job (first post: under 10). Detours out of a screen to finish a job (bar: zero). Disabled controls without a stated reason (bar: zero).

---

## Where things run

| Surface | Port | What you use it for |
| --- | --- | --- |
| What | Where |
| --- | --- |
| Platform (this round) | http://localhost:5101 — this worktree's own dev server |
| Marketing site | http://localhost:5000 (shared; may be off) |
| Postgres | localhost:5050, private DB `rocketease_pt` |
| Mailpit | http://localhost:5026 |
| MinIO | :5090 (CORS allows :5000/:5001 only — the test browser runs with web security off) |

**Start at the marketing site's Start button, or `/signup` when the marketing site is not running (say which in the run log) every time.** Landing straight on `/signup` skips
attribution, the first-touch payload, and the entire reason the marketing site
exists.

**This round owns :5101 and its two workers (general + media). Never stop a process whose command line lacks `eager-fjord`; :5001 belongs to another worktree.**

## Accounts

One persona, one real account. Never reuse another persona's — the whole point is
starting from nothing.

| Field | Convention |
| --- | --- |
| Email | `first.last+pt@example.com` |
| Password | `Persona-pass-2026!` (local only) |
| Organization / workspace name | exactly the name in the persona file, apostrophes included |

## Reading email in dev

Mail goes to Mailpit at http://localhost:5026 (invites, release forms, reminders).

**Absence is still not measurement (RULE #4).** If you did not go and look, write
"not checked". What must never happen is a run reporting that an email was sent
because a screen said so.

## Verifying what the UI claimed

Read-only, and only to confirm what the UI said it wrote:

```
docker exec rke-postgres psql -U rke rocketease_pt -c "select ..."
```

Read-only, to verify what the screen wrote. Never insert rows to make a screen work — that erases the finding.

---

## Issue files

Name: `NNN-short-kebab-slug.md`, a flat global sequence starting at `001-`. Global
rather than per-persona, because most defects live in the shared spine and
numbering them by who happened to find one implies an ownership that is not real.

Use [issues/_TEMPLATE.md](issues/_TEMPLATE.md). The header block is fixed:

```
**Status:** open · fixed · wontfix · duplicate of #NNN
**Severity:** blocker · major · minor · design · copy
**Found by:** P03 · Pine & Pixel Studio · act 4
**Surface:** Platform › Analytics › Overview
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** re-ran P03 act 4 — <what you did and saw>
**Blocked on:** — (pipeline · decision · scope, only when the fix could not be made)
```

**Title it the way the customer would say it.** The cause goes in **Where
it lives**, not in the heading (RULE #1).

| Severity | Means |
| --- | --- |
| blocker | cannot proceed · data loss · wrong money · a security exposure |
| major | a real job cannot be finished the way a person would do it, or a sentence on screen is FALSE |
| minor | friction, confusion, a wrong count, an ugly edge |
| design | breaks a binding design rule |
| copy | off-voice, jargon, wrong vocabulary — true, but the wrong words |

**When an issue is fixed, it stays.** Set `Status: fixed`, stamp `Fixed:`, and
record what the fix was, where it landed, and **how it was confirmed from the
screen**. A fix with no confirmation line is not fixed. This is a defect ledger,
not a queue.

There is deliberately **no index of issues**. `ls issues/` is the index, and a
hand-maintained table would be wrong within two runs.

## What is out of scope on a run

Fixing what the run finds is the job (RULE #3). These are the edges of it:

- **Redesigning a screen you are only passing through.** A screen you did not open
  as the persona gets no score and no rewrite.
- **A fix bigger than the surface under test.** File it, mark `Blocked on: scope`,
  say what it would take, and keep the run moving.
- **Running a migration.** Generate the file with `pnpm db:generate`; CI and the in-cluster Job apply it. Locally it may be applied to the private test DB `rocketease_pt` only
- **Restarting the dev server.** This round owns :5101 and its two workers (general + media). Never stop a process whose command line lacks `eager-fjord`; :5001 belongs to another worktree.
- **Committing or pushing.** Commit fixes on branch `persona-round-1`; merge only with Brandon's OK per PR (given for this round: test, fix, commit, merge).
- **Resizing the browser window.** Check 360px in device emulation or an iframe,
  never by resizing somebody's actual window.

## How to run one

1. Read the persona file top to bottom before touching anything.
2. Set `Status: in progress` and stamp the date in **Run log**.
3. Work the acts in order. Each act names its jobs and what "done" means.
4. Fill in the **Account** block as soon as signup gives you the values. A run
   nobody can revisit is a run nobody can confirm.
5. **On every screen you open**: score it in [rating.md](rating.md) in the one light theme (the black sidebar is the only dark surface; there is no user dark mode)
   and at 360px, and write its gap to 10 (RULE #6).
6. **On every defect**: file, fix, re-run the step as the persona, confirm in the
   issue, re-score the screen (RULE #3). Do not carry it to the end of the run.
7. Work the **standing checks** as you go. The persona file names its own instance
   of each.
8. Complete **Verification** honestly at the end, including what you skipped.
9. Set `Status: done` only when every act has a recorded outcome — including
   "blocked on a decision, issue #012". Silence is not an outcome.

## Definition of done — the whole exercise

- All 4 persona files at `Status: done`, every act with a recorded outcome
- Every defect in `issues/` carrying a status, and every `fixed` one carrying a
  confirmation line naming the screen it was re-proved on
- [rating.md](rating.md) scored for every screen the runs opened, each with a gap
  to 10, and the unreached ones still visibly `—`
- **4 complete working social presences** — every item in every persona's inventory built,
  working, and looking like its own thing rather than one template 4 times

4 scripts and no runs is nothing. 3 runs and one stock persona is
an unfinished deliverable that reads as finished. 4 runs with a hundred logged
defects and no fixes is a survey, which is not what this is.
