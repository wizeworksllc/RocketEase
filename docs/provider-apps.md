# Provider app registrations & approval status

Where each social platform's developer app stands, what is already configured, and exactly what to do
when an approval lands. Registration work was done 2026-08-29.

**Nothing here has been exercised against a live account.** Every adapter in `packages/providers` is
written and unit-tested against stubbed HTTP; the credentials below make the OAuth flows *possible*,
not proven. The mock provider (`PROVIDERS_ENABLE_MOCK=1`) remains the only end-to-end path.

Credentials live in `apps/platform/.env` (gitignored) and, for production, in Key Vault. No secret
appears in this file.

## Production status — verified 2026-08-30

Key Vault holds all 16 provider secrets and `platform-env` carries 21 keys. Deploy `fc9eded` rolled
them out; `/api/webhooks/{provider}` now answers:

| Result | Providers | Meaning |
|---|---|---|
| `200` + echoed challenge | meta | verify token matches; **ready for Meta to subscribe** |
| `403` | meta (wrong token), tiktok, linkedin, youtube | provider is configured; rejecting on token/signature, which is correct |
| `404 unknown provider` | pinterest, x | genuinely not configured — no credentials yet |

A `404` here always means "no credentials in this deployment" (`lib/providers.ts` only registers a
provider when its client id is present), never a routing fault. That distinction cost an afternoon.

## Next action

**Meta webhooks are subscribed** (2026-09-16). Page: `feed`, `mention`, `messages`. Instagram:
`comments`, `mentions`, `messages` — the six fields `metaInboxItemsFromWebhook` actually handles.
Callback `https://app.rocketease.com/api/webhooks/meta`, verified against the live endpoint and
confirmed after a reload. Note the dashboard's own warning: while the app is **Unpublished only test
webhooks sent from the dashboard are delivered** — no production events, not even from app admins.

App-level fields are not enough on their own: each Page must also be subscribed to the app
(`POST /{page-id}/subscribed_apps`). `channel.sync` does that on every run, for a Page and for an
Instagram account's linked Page (2026-12-15; nothing did it before). Until the app is published, a
DM channel with no webhook in 24 h is polled about every 4 minutes when quiet, not every 14.

Tech Provider verification cleared on 2026-09-18, so the gate in front of Meta App Review is now the
**submission itself**. The Dashboard checklist has six of ten items green; the four that are not are
*Customize the Messenger use case*, *Facebook Login for Business*, *App Review* and *publish the app* —
and the Messenger one is grey only because it waits on App Review, not on any setting. The submission
basket already holds all 24 items and matches the adapters exactly. The wizard has five sections
(Verification, App settings, Allowed usage, Data handling, Reviewer instructions); the last one wants a
screencast and test credentials, so **Meta, TikTok and Google are now all blocked on the same missing
thing: a demo video**.

One number to watch: the Marketing API use case sits at **Limited access, 0 of 500 API calls** with an
85% success-rate floor. Every other permission reads *Ready for testing*.
The dashboard says so plainly: *"Become a Tech Provider to submit to App Review and request access to
user data and data from other businesses."*

Then, in rough order: add a TikTok sandbox target user and connect it (that is what unblocks B2); copy
the Threads app secret into `THREADS_APP_ID` / `THREADS_APP_SECRET` and connect a profile; connect a
Bluesky account with an app password; Shopify for conversion tracking. Waiting on a reviewer: Pinterest
only — **LinkedIn Community Management came back granted**.

## Status check, 2026-12-22 (read in each console)

Where this disagrees with a line below, this is newer.

| Platform | Console says |
|---|---|
| TikTok Login Kit app `7679511401195653138` | **Live in production** since 2026-12-21, six scopes. The **Direct Post audit is a separate application** and was not submitted from this check: until it passes, posts are `SELF_ONLY` and `TIKTOK_APP_AUDITED` stays unset. |
| TikTok Business app `7719840996904828934` | Approved, but sign-in fails with `client_key`. TikTok support: the app description is over its 500-word limit, so the app never synced. They replace the text and resubmit. |
| Pinterest app `1658665` | **Trial access active**, Standard access pending. Keys in Key Vault since 2026-12-20. Trial Pins are visible only to their creator. |
| Meta and Threads | App Review **in progress** (most take up to 20 days). App still Unpublished. |
| LinkedIn app `263545132` | Development Tier; **review in progress**. |
| Google | Not checked (needs a passkey sign-in). |

## Entities

| Where | Name | Note |
|---|---|---|
| Registered company | **WizeWorks LLC** | California; 3727 East Paradise Ave, Visalia, CA 93292. Source of truth: `apps/web/lib/site.ts`. |
| Meta business portfolio | WizeWork LLC | Spelled **without** the `s`. Business verification already complete under that name. Worth reconciling — Meta's verification is bound to the portfolio name. |
| LinkedIn Company Page | WizeWorks | Page names need not match the legal name. |
| TikTok organization | WizeWorks | org id `7667130898638324754` |
| Google Cloud org | wize.works | project `rocketease` |

## Status by platform

| Platform | App / project | Credentials in `.env` | State |
|---|---|---|---|
| Meta (Facebook, Instagram, Messenger) | RocketEase — App ID `1488577546410666` | ✅ `META_APP_ID`, `META_APP_SECRET`, `META_WEBHOOK_VERIFY_TOKEN` | Configured, **Unpublished**. All 15 adapter scopes `Ready for testing` (fixed 2026-08-30). Dev-mode connect works for app-role users. Webhooks subscribed 2026-09-16 (test-only until published). |
| Threads | separate App ID `1558790839312850` | ⚠ `THREADS_APP_ID` set in local `.env` 2026-09-18; `THREADS_APP_SECRET` still empty (and neither is in Key Vault) | **Configured 2026-09-18.** Display name, redirect callback, uninstall callback and delete callback are all saved and verified after a reload. All six scopes the adapter sends are on the use case; the four it does not send were removed. Only the secret is left. |
| LinkedIn (unused) | RocketEase — client `86fk181ipt6rb5` (app `263549053`) | — | Company-verified, *Sign In with OpenID Connect* only. **Not the app RocketEase uses.** LinkedIn is not a sign-in provider here, and this app can never gain the Community Management API. |
| **LinkedIn** | RocketEase Community Management — client `86jcpr1hj2u7hi` (app `263545132`) | ✅ `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET` (local `.env` updated 2026-09-16; Key Vault updated 2026-11-28) | **Development Tier GRANTED** (2026-09-16). Twelve organization scopes on the Auth tab; redirect URLs added for production and `localhost:5001`. This is the real LinkedIn app — not a throwaway. Standard Tier needs a screencast. |
| TikTok | RocketEase — app `7679511401195653138`, client key `aw0hmw00gt9blqwz` | ✅ `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` (Key Vault moved from the sandbox pair to the live pair with this change) | **Live** since 2026-12-21. Public posting still needs the Direct Post audit. Domain `rocketease.com` verified. Sandbox `rocketease-dev` (id `7686179673482758151`) kept for tests. |
| YouTube / GA4 | Google Cloud project `rocketease` (`920126186446`), OAuth client `rocketease-providers` | ✅ `YOUTUBE_*`, `GA4_*` (shared client) | APIs enabled. Consent screen in **Testing**. |
| Pinterest | RocketEase — App id `1658665` (the first app, `1606292`, was denied) | ✅ in Key Vault | **Trial access active**, Standard access pending (2026-12-22). Redirect URI saved. |
| X | — | ❌ | **Deferred**: `tweet.write` needs a paid tier (~$100/mo). Not worth it before traction. |
| Bluesky | — | `PROVIDERS_ENABLE_BLUESKY=1` (no secret) | **Adapter built 2026-09-05** (`packages/providers/src/bluesky`). No developer console: a person signs in with an app password from bsky.app → Settings → Privacy and security → App passwords. OAuth (hosted `client_metadata.json`, DPoP) deferred. |
| Shopify (tracking) | — | ❌ `SHOPIFY_CLIENT_ID/SECRET` | Not started. |

## What is configured, per platform

### Meta
- **Tech Provider**, accepted 2026-09-16. This cannot be undone, and it is what a multi-tenant social
  tool has to be. It adds *access verification* and data-handling questions to App Review.
- Business verification: **Verified**, WizeWork LLC, portfolio `1675983323508921`.
- Access-verification answers as drafted (SaaS Platform; does not manage other portfolios;
  `https://rocketease.com`): the free-text answer is in `docs/provider-apps.md` history and in the
  console draft. Read it before submitting — it speaks for the company.
- Webhooks: Page `feed`/`mention`/`messages`, Instagram `comments`/`mentions`/`messages`.
- Use cases: Manage everything on your Page · Manage messaging & content on Instagram · Engage with
  customers on Messenger · Measure ad performance data with Marketing API (`ads_read` only, no ad-write)
  · Access the Threads API.
- Redirect URI `https://app.rocketease.com/api/connect/meta/callback`; deauthorize callback
  `…/api/connect/meta/deauthorize`.
- Privacy `rocketease.com/privacy`, Terms `rocketease.com/terms`, data-deletion **instructions** URL
  `rocketease.com/data-deletion`.
- App domain `rocketease.com`, Website platform `https://app.rocketease.com/`, category Business and pages.

### LinkedIn
- Both apps bound to the **WizeWorks** Company Page — LinkedIn states this "can't be undone".
- Redirect URLs on the main app: production **and** `http://localhost:5001/api/connect/linkedin/callback`
  (LinkedIn accepts localhost; Meta does not).
- Access form answers: use cases **Page management + Page analytics** only.

### TikTok
- Products: Login Kit · Content Posting API (**Direct Post** on) · Webhooks.
- Scopes granted: `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.publish`,
  `video.upload`, `video.list`.
- Redirect `https://app.rocketease.com/api/connect/tiktok/callback`; webhook
  `https://app.rocketease.com/api/webhooks/tiktok`.
- `rocketease.com` verified by DNS TXT record.

### TikTok sandbox `rocketease-dev`

Created 2026-09-16, id `7686179673482758151`, under app `7679511401195653138`. It saves without the
review fields, so it is where TikTok work belongs until the demo video exists.

- Products: Login Kit · Content Posting API (**Direct Post** on) · Webhooks.
- Scopes: `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.publish`, `video.upload`,
  `video.list` — the full set `packages/providers/src/tiktok/client.ts` asks for, minus the comment and
  insight scopes TikTok does not offer at this tier.
- Redirect `https://app.rocketease.com/api/connect/tiktok/callback`; webhook
  `https://app.rocketease.com/api/webhooks/tiktok`; Web/Desktop URL `https://app.rocketease.com/`.
- **The sandbox has its own client key and secret**, different from production. Testing against it means
  swapping `TIKTOK_CLIENT_KEY` / `TIKTOK_CLIENT_SECRET`, not reusing what is in `.env`.
- Still needed: **Sandbox settings → Target Users → Add account.** A sandbox only answers for TikTok
  accounts added there, and adding one means signing in as that account — a person's job, not ours.
- **2026-11-28: production Key Vault now holds the SANDBOX key and secret** (the consent screen reads
  "RocketEase (Sandbox)"). The first connect failed with a bare `TikTok API error (401)`: the pasted
  secret had a leading space (33 chars, not 32). The vault value was trimmed, the platform now trims every
  provider credential it reads, and the token step now logs TikTok's own `error: error_description`.
- **2026-11-28: the sandbox verified `rocketease.com` itself** (URL properties → Domain → DNS TXT
  `zINAZ…`, added in Cloudflare by hand next to production's `ftTd…`). A sandbox does not inherit
  production's URL properties. A verified domain covers its subdomains, so `app.rocketease.com/m/…` counts.
- **TikTok pulls media only from a verified domain**, and a storage URL is on `*.blob.core.windows.net`.
  Publish media therefore also gets an `ownedUrl` on `app.rocketease.com/m/<signed token>`
  (`lib/media/owned-url.ts`, 3 h), which streams the object with a 200 — TikTok treats any 3xx as invalid.
- **Unaudited means SELF_ONLY.** Every TikTok post goes out as *Only me* until `TIKTOK_APP_AUDITED=1` is set
  after approval; asking for anything wider is refused before the call, never silently narrowed.
  `privacy_level` is also checked against `creator_info` first. Photo posts: title ≤ 90, caption in
  `description` (≤ 4000), no duet/stitch fields.
- **2026-11-28/29, first live posts.** What each failure taught us:
  - `unaudited_client_can_only_post_to_private_accounts` — SELF_ONLY is not enough: the TikTok account itself
    must be **private** until the audit passes.
  - `file_format_check_failed` — TikTok takes JPEG/WebP only. Every image that is not a small JPEG/WebP now
    gets a WebP preview, and publishing sends that (`worker/handlers/asset/preview-rule.ts`).
  - The post screen must follow TikTok's *Direct Post API — Developer Guidelines*: nickname from
    `creator_info`, privacy with no default, interactions off by default, commercial disclosure, the Music
    Usage declaration. Built in `components/composer/tiktok-post-settings.tsx`; see `docs/app-review-demo.md`.
  - **Drafts** (`video.upload`): inbox video init or photo `MEDIA_UPLOAD`, ending at `SEND_TO_USER_INBOX`;
    the publish id starts `p_inbox_url~`. A status read can answer a bare 403 straight after init while the
    draft is delivered anyway, so a failed status read after a publish id is ambiguous, never a failure.
    Photo drafts need TikTok app 31.8+. Only TikTok documents drafts (`packages/providers/src/drafts.ts`).
  - Photo posts take **1–35** images; one photo is a post (`formats` includes `image`).

### TikTok Business app (Accounts API) — comments and daily insights

- **Why a second app:** Login Kit apps cannot get `comment.list`, `comment.list.manage` or `user.insights`.
  Those live in TikTok API for Business (business-api.tiktok.com › My Apps), app "RocketEase", app id
  `7719840996904828934`, created and **Approved** 2026-12-16. The Accounts API Access Application Form was submitted 2026-12-16.
- **One TikTok account, two sign-ins.** The customer connects TikTok as before (Login Kit: posting), then
  chooses **Turn on comments** on the account row. That runs the Business sign-in
  (`/api/connect/tiktok-business/start` → `/callback/`) and stores the grant on the SAME connection as
  `Credential.linked` (`apps/platform/lib/connections/linked.ts`). TikTok gives each app its own `open_id`,
  so the two are matched by username, or display name when TikTok sends no username.
- **Posting stays on Login Kit for now.** The Accounts API can also publish (`/business/video/publish/`).
  Decision 2026-12-16: move posting over only after approval and a live test.
- **Env** (Key Vault, optional): `TIKTOK_BUSINESS_APP_ID`, `TIKTOK_BUSINESS_SECRET`. The button stays
  hidden until both are set. The sign-in URL is built in `business-auth.ts`, never copied from the portal:
  the portal's copy carries the first redirect URL it lists, and the code exchange must send the same one.
- **Redirect URLs** (both lists): `https://app.rocketease.com/api/connect/tiktok-business/callback/`, with the
  final `/` TikTok requires. Added 2026-12-16; the old entries without `/` are still listed and unused.
- Tokens: access 1 day, refresh 1 year (`accounts-api-authentication/v1.3`). A refused renewal switches
  comments off with TikTok's reason and never breaks posting.

### TikTok app-review write-up (B3), drafted, not reviewed

892 characters. Nobody has checked this against what the product actually does today; read it before it
goes anywhere near a submission.

> RocketEase is a social marketing tool for businesses and agencies. A customer plans, publishes and
> measures posts across their own connected accounts from one place.
>
> Login Kit: the customer connects their own TikTok account by OAuth. user.info.basic reads open id,
> avatar and display name to label that account in our UI. user.info.profile reads profile_deep_link and
> bio_description to show the account and link back to it. user.info.stats reads follower and video
> counts for the analytics screen.
>
> Content Posting API: video.publish direct-posts a scheduled video to the customer's own profile at the
> time they chose. video.upload sends a video as a draft when the customer prefers to finish it in
> TikTok. video.list reads their public videos so published posts can be reconciled and reported on.
>
> Webhooks: we receive post status updates, so a publish result is recorded without polling.

### Google
- APIs enabled: YouTube Data v3, YouTube Analytics, Analytics Data, Analytics Admin, My Business
  Account Management, My Business Business Information, Business Profile Performance.
- One OAuth client with six redirect URIs — `/api/connect/youtube/callback`,
  `/api/connect/google_business/callback` (note the **underscore**), `/api/tracking/ga4/callback`,
  each on production and `localhost:5001`.
- Sign-in client `rocketease-web` is separate and unchanged.

#### Verification submission (started 2026-09-17)

On 2026-12-19 the live Data Access list was saved and rechecked. The web client uses
`openid`, `userinfo.email` and `userinfo.profile`. The providers client uses
`youtube.readonly`, `youtube.upload`, `youtube.force-ssl`, `yt-analytics.readonly` and
`analytics.readonly`. The four sensitive scopes need justification and the form needs a video link.
Each provider requests its own scopes with incremental authorization off. Check the actual
consent list on a returning account before filming. Changing the project's scope list does
not revoke previous grants.

Suggested justification:

> RocketEase is a social marketing platform. A business connects its own YouTube channel and its own
> GA4 property; only the workspace that connected an account can see its data.
>
> youtube.readonly - list the channels the signed-in person owns so they can choose which one to
> connect, then read video metadata afterwards to reconcile what we published.
>
> youtube.upload - videos.insert is the only way to publish a scheduled video or Short. Google
> publishes no narrower upload scope.
>
> youtube.force-ssl - commentThreads.list and comments.insert both require it. We show comments in one
> inbox and send the reply the person types. youtube.readonly cannot write a reply, and there is no
> comments-only scope.
>
> analytics.readonly - read-only GA4 reports, used to attribute website conversions back to the posts
> that drove them. We request no GA4 write scope.
>
> We do not sell this data, use it for advertising or profiling, license it to data brokers, or train
> machine-learning models on it.

The last paragraph is quoted from our own published policy
(`apps/web/content/legal/privacy/data.ts:45`), not asserted.

#### Demo video — the shot list

Google's note says the video "must include **all** OAuth clients that you assigned to this project".
The Clients page lists exactly two, so **both** have to appear: `rocketease-web` (Better Auth sign-in)
and `rocketease-providers` (every provider connection). Record as `brandon@wize.works`, the only test
user. An unlisted upload is fine.

**Show the "Google hasn't verified this app" screen. Do not click past it off camera** — Google's own
note says it is expected and must be in the video.

1. Address bar on `https://app.rocketease.com`, so the domain matches the authorized domain.
2. **`rocketease-web`** — sign out, then sign in with Google. Consent screen, then the app.
3. **`rocketease-providers` / YouTube** — Connected accounts → Connect YouTube. Let the consent
   screen list the scopes on camera, accept, then show the channel picker (`youtube.readonly`).
4. `youtube.upload` — Create a post with a video and publish it to that channel.
5. `youtube.force-ssl` — Inbox → a comment on that video → type a reply and send it.
6. `yt-analytics.readonly` — the channel's Analytics screen.
7. **GA4** — Settings → Tracking → enter the property ID. Show the Google read-only grant
   (`analytics.readonly`), import status and a report with GA4 attribution and conversions.

Keep the sign-in, YouTube and GA4 consent screens in English. Use real data and keep
credentials, authorization codes and other accounts out of the recording.

## Blockers, and who can clear them

| # | Blocker | Owner | Blocks |
|---|---|---|---|
| ~~B1~~ | ~~Provider env vars not in the running container~~ — **resolved 2026-08-30.** Two causes: the six Google secrets were absent from Key Vault, and `envFrom.secretRef` is read once at pod start so a rebuilt Secret was never picked up. Fixed by adding the secrets and by hashing `platform-env` into a `rocketease.works/env-hash` pod-template annotation (`fc9eded`) | — | — |
| ~~B2~~ | ~~TikTok demo video~~ — accepted; app live 2026-12-21 | — | — |
| B3 | TikTok **Direct Post audit** (developers.tiktok.com/application/content-posting-api) | us to apply, then TikTok | public TikTok posts; until then five users a day, private accounts, *Only me* |
| ~~B4~~ | ~~LinkedIn Community Management review~~ — **granted at Development Tier**, seen 2026-09-16 | — | — |
| B5 | Pinterest Standard access review | Pinterest | Pins other people can see |
| B6 | Google app verification. Data Access updated for sign-in, YouTube and GA4. Check the video against the shot list, then supply an unlisted link and the scope justification. | us | Google review |
| B7 | Deferred separately. Business Profile requires [API approval](https://developers.google.com/my-business/content/prereqs). After approval, restore `business.manage` in Data Access, configure both `GOOGLE_BUSINESS_*` credentials and set `PROVIDERS_ENABLE_GOOGLE_BUSINESS=1` for platform and workers. Restart both and test before advertising support. | Google and us | Business Profile only |
| B8 | DMCA designated agent not registered with the U.S. Copyright Office | us | §512(c) safe harbour (not a provider gate) |
| ~~B9~~ | ~~Meta access verification~~ — **CLEARED 2026-09-18.** Submitted 09-16 7:54 PM, and the console now reads *"Your business was verified as a Tech Provider."* Two days, not five. | — | — |

## When an approval lands — resume here

**LinkedIn Community Management approved (B4) — this happened, and it reshaped the integration.**

Confirmed 2026-09-16: on app `263545132` the product sits under *Added products* at **Development Tier**,
and the Auth tab lists `r_organization_social`, `w_organization_social`, `rw_organization_admin`,
`r_organization_followers`, `r_organization_social_feed`, `w_organization_social_feed`, `w_member_social`,
`w_member_social_feed`, `r_basicprofile`, `r_member_postAnalytics`, `r_member_profileAnalytics`,
`r_1st_connections_size`.

**The plan that used to be written here — "then request Community Management on the main app" — does not
work.** The button is disabled on app `263549053`, and LinkedIn says why in a tooltip:

> This API product requires that it be the only product on the application for legal and security reasons.
> This product cannot be requested because there are currently other provisioned products or other pending
> product requests. A new developer application can be created to request this product.

So `263545132` is permanently the LinkedIn app, and `263549053` (Sign In with OpenID Connect) is
permanently unused — LinkedIn is not a sign-in provider in RocketEase, so nothing needs it. Done 2026-09-16:

1. Redirect URLs added to `263545132`: production and `http://localhost:5001/api/connect/linkedin/callback`
   (LinkedIn accepts localhost, so **LinkedIn is the one network testable without deploying**).
2. `packages/providers/src/linkedin` moved off OpenID Connect. `SCOPES.identity` is now `r_basicprofile`
   and `userinfo()` calls `GET /v2/me` (with `X-RestLi-Protocol-Version: 2.0.0`), because an app without
   OIDC has no `openid` to call `/v2/userinfo` with. `email` and `r_organization_admin` left `DEFAULT_SCOPES`
   — neither is granted on this app, and an ungranted scope fails the whole authorize.
3. Local `apps/platform/.env` points at `86jcpr1hj2u7hi`.

Still to do:

- ~~Key Vault pointed at the old app~~ — **fixed 2026-11-28.** Both vault entries now hold app
  `86jcpr1hj2u7hi`; deploy run `46193221817` rolled it out, and `printenv` in the platform and worker
  pods reads the new id.
- ~~First production connect~~ — **done 2026-11-28**, WizeWorks Page into the WizeLens workspace. It found
  two bugs: `LinkedIn-Version` `202411` had sunset ("Requested version 20241101 is not active"; now
  `202611`, sunset 2027-11-16), and reading comments needs `r_organization_social_feed` /
  `w_organization_social_feed` — `r_organization_social` alone gets a 403 on
  `partnerApiSocialActions.GET_ALL`. Both scopes are on the Auth tab; the adapter now asks for them.
- Standard Tier on `263545132`: form plus a screencast of each use case.
- Then request *Share on LinkedIn* if member posting ever needs more than `w_member_social`.

**TikTok app approved — happened 2026-12-21.** Production held the sandbox pair, so the live pair replaced it
in Key Vault. TikTok gives each app its own `open_id`: a reconnect after the swap returns an unknown id for a
known account. `lib/connections/moved.ts` matches it by username and moves the channel, so its posts stay with it.
Every TikTok account must be reconnected once.

**TikTok Direct Post audit passed.** Set `TIKTOK_APP_AUDITED=1` for platform and worker, then deploy.

**Pinterest approved.** Copy App ID and secret into `PINTEREST_APP_ID` / `PINTEREST_APP_SECRET`, then
add the redirect URI `https://app.rocketease.com/api/connect/pinterest/callback`.

**Google verification passed (B6).** The consent screen goes to In production as part of *starting*
the review, not after it finishes — see B6. Until that click, only listed test users can complete
*any* Google OAuth flow; `brandon@wize.works` is the only one.

**Meta review.** Set the Data Deletion Request **callback** URL
(`…/api/connect/meta/data-deletion`) in Facebook Login settings, replacing the instructions URL, once
B1 is cleared and the endpoint answers. Then configure webhooks and submit for review.

## Gaps between granted scopes and what the adapters ask for

- **TikTok does not offer** `comment.list`, `comment.list.manage` or `video.insights` at this tier —
  they were not in the scope picker. `packages/providers/src/tiktok/client.ts` declares them under
  `SCOPES.comments`, `SCOPES.reply` and `SCOPES.insights`. **TikTok inbox and insights cannot work**
  until those are granted separately; check `capsFor()` degrades rather than throwing.
- **LinkedIn `r_member_social` is closed** — LinkedIn is not accepting requests. Not in
  `DEFAULT_SCOPES`, so nothing to change; do not add it.
- ~~**Threads** scopes~~ — **closed 2026-09-18.** The use case now carries exactly the six in `DEFAULT_SCOPES`
  (`threads_basic`, `threads_content_publish`, `threads_read_replies`, `threads_manage_replies`,
  `threads_manage_insights`, `threads_keyword_search`). `threads_manage_mentions` was added by mistake and
  removed again: the adapter declares `mentions: false`, and asking for a permission the code never uses is a
  documented rejection reason. Webhooks (`replies`, `mentions`) still need Advanced Access.

## Console gotchas worth remembering

- **Adding a Meta use case does NOT add its permissions.** The use case appears configured while most of
  its permissions sit at `Add` rather than `Ready for testing`, and the login dialog then fails with
  *Invalid Scopes* naming exactly those. Open each use case → Permissions and add every scope the adapter
  requests. Adding one often pulls in its dependents (`instagram_basic` brought in content_publish,
  manage_comments and manage_insights); a scope shared with another use case shows a confirmation modal
  first. Verify by loading the authorize URL directly — a good dialog shows "Continue as …", not an error.
- **Synthetic `.click()` does not work in the Meta console** (as in Google Cloud). Compute coordinates from
  `getBoundingClientRect()` and click for real, or the Add silently does nothing.
- **Meta silently discards `http://localhost` redirect URIs.** Enforce HTTPS is locked on; the page
  still says "Changes saved" and the URI is simply gone on reload. Use the mock provider locally, or an
  HTTPS tunnel.
- **Meta discards App domains unless a matching Website platform exists.** Add platform → Website with
  a Site URL first, then the domain chip persists.
- **Meta's Facebook Login settings need the bottom `Save Changes` button.** The per-field "Changes
  saved" toast does not commit the form — reload to confirm.
- **LinkedIn's Community Management API refuses to coexist with any other product**, which is why a
  second app exists. See the resume steps above.
- **TikTok requires the app icon to be exactly 1024×1024.** `images/icon.png` is 1254px; resize first
  (`sharp(...).resize(1024,1024,{fit:'contain',background:'#fff'})` from `apps/platform`).
- **TikTok's production form saves all-or-nothing.** `Save` on a Production draft runs the FULL
  submission validation, so while the demo video is missing it refuses — and everything typed is gone on
  reload, with only a small *"This form has 1 error"* banner to say why. That is almost certainly how the
  products and scopes this document once claimed were configured came to vanish: they were entered, Save
  looked like it worked, and nothing persisted. **Configure the Sandbox instead**, which saves fine, and
  fill the production form in one pass on the day the video exists.

## Related

- `packages/providers/README.md` — per-provider scopes, endpoints and tier/quota gates.
- `docs/tracking.md` — GA4 / Shopify / webhook conversion sources.
- `docs/IMPLEMENTATION_PLAN.md` §Milestone 11 — the legal pages these registrations depend on.
