# 014 — Inviting a teammate showed raw role codes, a bare email, a silent resend, and a setup list the teammate could not use

**Status:** fixed
**Severity:** minor
**Found by:** P03 · Pine & Pixel Studio · act 2
**Surface:** Platform › Team, invite email, /invite, sign-up, Home
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

Team listed roles as "creator", "client approver" (lowercase codes); nine screens drew role names three different ways. The plain-text invite email said only "Priya invited you to Pine & Pixel Studio. Accept: <link>" — no workspace, role or expiry. Inviting the same address again said "Invitation sent" while silently cancelling the first link. Sign-up from the invite did not fill in the invited email. Jordan (Creator) landed on a 6-step setup list for things only an owner can do.

## What should have happened

Roles read the same everywhere; the email names the workspace, role and expiry; a resend says the old link stopped working; the invited email is filled in; the setup list shows only to people who can change the workspace.

## How to reproduce

As an owner, invite jordan.lee+pt@example.com as Creator twice; read the Mailpit text part; open the link signed out; sign up; land on Home.

## Why it matters

The first minutes of a new teammate decide whether the agency trusts the tool with its clients.

## Where it lives

lib/role-label.ts (new, used in 13 places); lib/mail/templates/workspace.ts; lib/actions/team.ts (writeInvitation/queueInviteMail, resend message); app/invite/[token]/page.tsx + auth forms (email=); home/page.tsx (checklist gated on workspace.settings)

## The fix

One roleLabel() for every role name; full plain-text email; "New invitation sent… The earlier link no longer works."; invite links carry email= into sign-up and log-in; checklist hidden without workspace.settings.

## Confirmed by

> Re-ran Act 2: Team shows Creator/Client approver; Jordan's Home opens on "Good to see you, Jordan." with no setup list; the signup link carries the address.

## Rating effect

Team Design 8 → 9
