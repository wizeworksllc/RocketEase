# 052 — Reconnect made the Threads account vanish, and Cancel tried to delete it

**Status:** fixed
**Severity:** blocker
**Found by:** Meta App Review screencast · WizeLens (production) · reconnect Threads
**Surface:** RocketEase › Connected accounts › Choose accounts
**Filed:** 2026-12-08
**Fixed:** 2026-12-08
**Confirmed by:** — (production re-check after release)
**Blocked on:** —

## What happened

1. Connected accounts › Threads profile @wize.works › **Reconnect**. Threads asked to continue; we continued.
2. "Choose accounts for WizeLens" showed the profile greyed out, "Already connected", and a grey **Add selected accounts** that could not be pressed.
3. The only way out was **Cancel and discard connection**. It showed "Something went wrong on our side", reference 4200882274.
4. Back on Connected accounts, Threads was gone from the list. A "Connection in progress · Threads" card offered **Choose accounts** (the same dead end) and **Cancel** (the same delete).

## What should have happened

A reconnect refreshes the sign-in and returns to the list with the account still there.

## How to reproduce

Every time, on any network whose accounts are all already connected (one-profile networks such as Threads, TikTok, Bluesky).

## Why it matters

The account disappears from the list, and the offered Cancel deletes the connection; channels reference it with `ON DELETE CASCADE`, so a delete that succeeded would take the account and its history with it. Here a further reference refused the delete, which is the error page.

## Where it lives

- `apps/platform/lib/connections.ts` `persistConnection`: a reconnect set the connection to `selecting`, which `lib/accounts/screen.ts` hides.
- `apps/platform/components/channel-select-form.tsx`: no way to finish when every account is already here.
- `apps/platform/lib/actions/connections.ts` `discardConnection`: deleted connections that have accounts.

## Fix

- A reconnect of a connection with live accounts keeps it `active`.
- Choose accounts on a reconnect says the accounts are refreshed, and **Done** finishes: `selectChannels` refreshes the live accounts (names, pictures, page tokens) and adds any new tick.
- `discardConnection` refuses a connection that has any account.
- `e2e/reconnect.spec.ts` reconnects the demo profile and checks it stays listed.

> Production: the WizeLens Threads connection is parked in `selecting` from this run. After release, Connection in progress › Choose accounts › Done puts it back.
