# 039 — Voice repeated its intro; onboarding sent agencies into the full app and named their client "Workspace name"

**Status:** fixed
**Severity:** minor
**Found by:** P04 · Lumen Yoga Studio · act consistency sweep
**Surface:** Platform › /brand/voice, /onboarding (Connect step)
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P04 re-run, 2026-12-02
**Blocked on:** —

## What happened

Brand › Voice opened with two intros that both began "How the brand sounds". During onboarding, connecting a network went to /app/:ws/accounts/select inside the black sidebar shell, so setup looked finished half way; on a phone the network mark sat alone on a line above the account name. On step 1, ticking "We run social for clients" left the next field labelled "Workspace name" and pre-filled with the agency's own name, under a checkbox that came after it.

## What should have happened

One intro. Choose accounts stays inside the onboarding frame (step 2 of 5) and returns to the Connect step.

## How to reproduce

Open Brand › Voice. Then open /onboarding?step=connect&workspace=<id>, connect the demo network and Allow.

## Why it matters

The first five minutes decide whether a new customer finishes setup.

## Where it lives

components/brand/voice-form.tsx; lib/connections/channel-choices.ts (new); app/onboarding/select/[connectionId]/page.tsx (new); app/app/[workspaceId]/accounts/select/[connectionId]/page.tsx; components/channel-select-form.tsx

## The fix

The form's intro says only what the page blurb does not (AI writing uses it as a guide, nothing goes out until a person sends). The in-app select page sends any /onboarding return to /onboarding/select, which renders the same form from one shared loader inside OnboardingFrame; this covers every connect path (OAuth callback and credential forms). Mark and name are one unit. Step 1 asks the agency question first; for a client workspace the field reads "Your first client's name" and starts empty.

## Confirmed by

> Connected the demo network from the Connect step at 1440 and 390: landed on /onboarding/select with the step rail, no sidebar. Voice shows one intro. A new sign-up (Tomás Reyes, Reyes & Lane Social) ticked agency: the label changed and the field emptied; switching to "Our own agency" restored the organization name.

## Rating effect

—
