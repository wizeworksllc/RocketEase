# Provider permission audit — 2026-12-15

Every developer console checked by hand against the scopes the adapters in `packages/providers` send.
Where this disagrees with `docs/provider-apps.md`, this is newer.

## Result per network

| Network | Code asks for | Console has | Gap |
|---|---|---|---|
| Facebook / Instagram / Messenger (app `1488577546410666`) | 16 scopes in `meta/index.ts` | All 16 *Ready for testing* | App still **Unpublished**; App Review not submitted. *Human Agent* feature not requested (code already says so in `messaging.ts`). *Business Asset User Profile Access* not requested. |
| Threads (same app, Threads use case) | 6 scopes in `threads/index.ts` | All 6 *Ready for testing* | `threads_manage_mentions` not added — mentions of the account never reach the Inbox. `threads_keyword_search` still needs App Review for public results. |
| LinkedIn (app `263545132`) | 7 scopes in `linkedin/index.ts` | All 7 on the Auth tab | Community Management API is **Development Tier**: own Page only. Customers need Standard Tier (form + screencast). |
| YouTube / Business Profile / GA4 (project `rocketease`) | 6 scopes | All 6 on Data Access, plus openid/email/profile | Audience is *In production* but **branding is not verified**, so verification cannot start. GBP quota-0 gate unchanged. |
| TikTok — TikTok for Developers (app `7679511401195653138`) | 6 base scopes | Sandbox has them; **production draft is empty** | Needs the demo video before production saves. |
| TikTok — comments and daily insights | `comment.list`, `comment.list.manage`, `video.insights` | **Cannot exist on this app** | See below. |
| Pinterest (app `1606292`) | `boards:read`, `pins:read/write`, `user_accounts:read` | — | **Trial access DENIED** (was recorded as pending). No reason on the page and no email survives. |
| X | — | — | Deferred (paid tier). |
| Bluesky | app password | — | No console. |

## TikTok comments need a second TikTok app

TikTok has two developer programs with separate apps, keys and sign-in:

- **TikTok for Developers** (`developers.tiktok.com`): Login Kit, Content Posting API. Our only app. Its product list has
  no comment product, so `comment.list` can never be granted on it.
- **TikTok API for Business** (`business-api.tiktok.com`): the *TikTok accounts* permission group covers every endpoint
  `tiktok/inbox.ts` and `tiktok/insights.ts` call (`/business/get/`, `/business/comment/list/`,
  `/business/comment/reply/list/`, `/business/comment/reply/create/`, and `/business/comment/hide/`).

**Code consequence:** `biz()` in `tiktok/client.ts` sends the Login Kit token to `business-api.tiktok.com`. That token is
not valid there, so this path could not have worked even with the scopes. A second TikTok authorization against the
Business app is needed before comments work.

**Steps, in order (TikTok's own instructions):**

1. Developer registration for WizeWorks LLC — **submitted 2026-12-15**, review up to 3 days.
2. *Accounts API Access Application Form* (linked from the warning beside *TikTok accounts* in the Create App form) —
   needs a business-registration document or a verified Business Center ID, a **screen recording** (a prototype is
   accepted), and the TikTok for Business login email. Submit once; TikTok says it must come **before** the app.
3. Create the Marketing API app with *TikTok accounts* selected. Ads groups can be added when ads are built (roadmap
   phase 4).

## The one blocker most of this shares

A demo recording. Meta App Review, TikTok production, the TikTok Accounts API form, Google verification and LinkedIn
Standard Tier all ask for one.
