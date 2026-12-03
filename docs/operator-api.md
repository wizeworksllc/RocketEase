# Operator API — RocketEase in the WizeWorks console

RocketEase is run from the WizeWorks operator console (`admin.wize.works`, repo
`wizeworks/admin`), next to sparx. The console signs operators in and checks their
capabilities; RocketEase only answers calls that carry the shared token. Mockup
approved 2026-12-01: https://claude.ai/artifact/1spbZ1AGnAS5A7SqP9Py5h

`/staff` and `staff_user` were removed on 2026-12-02, after the console section was
checked live. A self-hosted install has no operator API: its owner runs it, and its
betas come from the licence's `features` or `BETA_FEATURES`.

## Transport

- Base URL: `ROCKETEASE_OPERATOR_URL` in the console
  (`http://platform.rocketease.svc.cluster.local` in production, `http://localhost:5001` locally).
- Every call carries:
  - `x-rocketease-operator-token`: `ROCKETEASE_OPERATOR_TOKEN`, the same value on both sides
    (secret `rocketease-operator-token` in `kv-wizeworks-prod-cus` for the console and in
    RocketEase's own vault for the app; optional on both, so a missing one never blocks a deploy).
  - `x-rocketease-operator-id`: the operator's id.
  - `x-rocketease-operator-email`: the operator's email (written into the customer's audit log).
- RocketEase compares the token in constant time and fails closed: no token configured
  (always, in self-hosted mode) means every route answers **404**; a wrong token is **401**.
- The routes answer only on the in-cluster host (`*.svc.cluster.local`) or localhost, so the
  public hostname never serves them even with the token.
- Errors: `{ "error": "<sentence>" }` with 400 / 401 / 404 / 500. Responses are `no-store`.
- Money is a number of US dollars; dates are ISO 8601 strings; months are `YYYY-MM` (UTC).
- `ceilingUsd`, `perJobCeilingUsd` and every `percent` are `null` when no limit is configured:
  show "No limit set", never a bar against zero.

## Routes

### `GET /internal/operator/organizations?q=&beta=&limit=50&offset=0`

`q` matches name or slug (case-insensitive). `beta` is a feature key; only organizations
where it is ON are returned.

```json
{
  "items": [{
    "id": "…", "name": "Demo Agency", "slug": "demo-agency", "createdAt": "…",
    "workspaces": 3, "members": 4,
    "betas": [{ "feature": "media.generation", "label": "Media generation", "on": true }],
    "spendUsd": 4.12
  }],
  "total": 1, "ceilingUsd": 25, "month": "2026-12"
}
```

### `GET /internal/operator/organizations/:id`

```json
{
  "id": "…", "name": "…", "slug": "…", "createdAt": "…", "workspaces": 3, "members": 4,
  "betas": [{
    "feature": "music.library", "label": "Music library", "description": "…",
    "on": true, "state": "enabled", "grantedBy": "brandon@wize.works",
    "updatedAt": "…", "note": "…", "expiresAt": null
  }],
  "spend": {
    "month": "2026-12", "vendorCostUsd": 4.12, "ceilingUsd": 25,
    "byKind": [{ "kind": "image", "label": "Pictures", "jobs": 6, "vendorCostUsd": 1.2, "credits": 48 }],
    "music": { "mixes": 2, "credits": null }
  }
}
```

`state` is `"enabled"`, `"disabled"` (an explicit revoke) or `null` (never set). `on` is the
access decision, which also accounts for expiry and the env bootstrap. Costs count a job in the
UTC month it was created, once its vendor cost is recorded (the same rule as the ceiling).
`music.mixes` counts mixes finished that month; `music.credits` is `null` when mixes were made
but no `music-track` price is set, because an unpriced mix writes no usage row.

### `POST /internal/operator/organizations/:id/betas`

Body `{ "feature": "music.library", "enabled": true, "note": "…", "expiresAt": "2026-12-31" | null }`.
Answers `{ "beta": <one beta, shape above> }`. Audited against the target organization as
`operator.feature_grant` / `operator.feature_revoke` with the operator's email.

### `GET /internal/operator/spend?month=2026-12`

```json
{
  "month": "2026-12", "ceilingUsd": 25, "perJobCeilingUsd": 3,
  "vendorCostUsd": 5.0, "jobs": 15, "nearLimit": 0,
  "highest": { "organizationId": "…", "name": "Demo Agency", "percent": 16 },
  "byVendor": [{ "vendor": "fal", "label": "fal", "jobs": 9, "vendorCostUsd": 3.8 }],
  "byOrganization": [{ "organizationId": "…", "name": "…", "jobs": 10, "vendorCostUsd": 4.12, "percent": 16 }],
  "epidemic": { "creditsUsed": 5400, "creditsTotal": 25000, "downloads": 4, "previews": 14 },
  "songs": { "bought": 2, "mixes": 9, "costUsd": null }
}
```

`nearLimit` counts organizations at 80% of `ceilingUsd` or more. `byOrganization` lists only
organizations with a cost that month. `epidemic` counts every recorded Epidemic call ever
(the free credits do not renew), not the month; it is `null` when the catalogue is not Epidemic.
`songs` is the month: `bought` = song downloads (each one is paid once and reused by every
customer, `MUSIC_SHARED_DOWNLOADS`), `mixes` = music mixes finished, `costUsd` = what the
downloads cost us from `MUSIC_DOWNLOAD_COST_USD`, `null` when a download has no recorded price.
Song cost is NOT in `vendorCostUsd`, which stays what the media ceiling counts.

## Capabilities (console side)

`rocketease:read` (the pages), `rocketease:beta` (turn a beta on or off), `rocketease:spend`
(see costs). Default deny, like every other console capability.
