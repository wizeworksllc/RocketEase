# 024 — The audit log printed raw codes, ids, ISO dates and full browser strings

**Status:** fixed
**Severity:** minor
**Found by:** P03 · Pine & Pixel Studio · act 8
**Surface:** Platform › Settings › Audit log
**Filed:** 2026-12-02
**Fixed:** 2026-12-02
**Confirmed by:** P03 re-run, 2026-12-02
**Blocked on:** —

## What happened

Rows read "approval_policy · create", target "workspace_membership", detail "shareId: 25f5…, userAgent: Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit…", "expiresAt: 2027-01-02T02:33:26.921Z", "surface: action:saveDraft". The removal of Jordan showed "—": no name.

## What should have happened

Words a person can scan; who was removed.

## How to reproduce

Open Settings › Audit log after a share view and a member removal.

## Why it matters

Agencies show this log to clients when something goes wrong.

## Where it lives

lib/audit/note.ts (new) + test; lib/audit/queries.ts; components/settings/audit-log.tsx; lib/actions/team.ts

## The fix

noteOf() hides *Id/surface keys, names the device, writes dates and booleans in words; action and target codes humanized; the filter list uses the same words; removal notes "Jordan Lee (Creator)".

## Confirmed by

> Audit log rows now read "Report · share view · ip: :::, on iPhone or iPad" and "Report · share create · passcode: no, expires at: Jan 2, 2027, 2:33 AM UTC"; note tests 3/3.

## Rating effect

Audit log Design 6 → 9
