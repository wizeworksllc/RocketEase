# 018 — A creator whose post was sent back had no way to see it from Home, and Create did not say what to change

**Status:** fixed
**Severity:** major
**Found by:** P03 · Pine & Pixel Studio · act 5
**Surface:** Platform › Home, Create, Notifications
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

After Priya rejected Jordan's post, his Home showed calendar, inbox and campaigns — nothing about the rejection. Create's yellow box said "Changes were requested" without the reviewer's words. Create's submit skipped the shared feedback path: no success toast ("Sent for review. Due …" was written and never shown) and errors as a red inline bar. Notices read "Post · 2 Dec: rejected".

## What should have happened

Home lists what is waiting on you; Create quotes the reviewer; submit gives a toast.

## How to reproduce

Reject a creator's request with a comment; sign in as the creator; open Home.

## Why it matters

The creator's next job was invisible; work stalls on agency teams.

## Where it lives

home/waiting.tsx (new), lib/approvals/notes.ts (new), create/load.ts, composer/index.tsx, composer/use-composer.ts, lib/actions/approvals.ts

## The fix

"Waiting on you": To review / Sent back to you with the reviewer's quote, one click into Create; Create quotes the note; submit runs through useActionFeedback.run; notice titles "Rejected: <post>".

## Confirmed by

> Jordan's Home: "Sent back to you (1) · Post · 2 Dec · “Le texte est vide — …”"; click → Create; fixed text → new pending request in the DB.

## Rating effect

Home Ease 7 → 9
