# App review demo videos — the plan

Written 2026-11-28. Four networks need a screencast before they grant wider access. This page says what
each video must show, what has to exist first, and in what order to record.

## How to record (all four)

- One video per network. One take is fine; cut mistakes afterwards.
- Windows Snipping Tool records the screen to MP4 (`Win+Shift+R`). Clipchamp (built in) trims and adds captions.
- 1080p, Chrome, one window, English UI. Close other tabs — nothing private on screen.
- Keep the address bar visible the whole time: `https://app.rocketease.com/...`.
- Add a short caption on each step naming the permission it shows (`pages_manage_posts`, `video.publish`…).
  A reviewer checks every scope against the video; a scope not shown is a reason to refuse it.
- Sign in, connect, and consent ON CAMERA. Never cut away from a consent screen.

## Order

| # | Network | Ready? | What is missing |
|---|---|---|---|
| 1 | LinkedIn (Standard Tier) | **Yes** | Nothing — WizeWorks Page is connected in WizeLens. |
| 2 | TikTok (Direct Post audit) | **After this deploy** | The TikTok post panel is built (below). |
| 3 | Google (YouTube, Business Profile, GA4) | **No** | No Google account is connected in production yet. |
| 4 | Meta (Facebook, Instagram, Ads) | **No** | Page and Instagram are in the jotacular workspace (Instagram disconnected); no ad account shown yet. |

## 1. LinkedIn — Standard Tier on app `263545132`

1. Sign in to RocketEase. Open the WizeLens workspace.
2. Connected accounts → Connect LinkedIn → LinkedIn consent screen → pick the WizeWorks Page.
3. Create → write a post → publish to WizeWorks (`w_organization_social`). Open it on LinkedIn.
4. Analytics for that Page (`r_organization_social`, `rw_organization_admin`).
5. Inbox → a comment on that post → reply (`r_/w_organization_social_feed`).

## 2. TikTok — Content Posting API, Direct Post

**Built 2026-11-28.** TikTok's *Direct Post API — Developer Guidelines*
(`developers.tiktok.com/doc/content-sharing-guidelines`, updated 2026-08-04) set rules for the post
screen. Create now shows a TikTok panel for every selected TikTok account
(`components/composer/tiktok-post-settings.tsx`), and the publisher checks the same rules
(`packages/providers/src/tiktok/post-fields.ts`, `creator.ts`):

1. The creator's nickname and avatar, read fresh from `creator_info` each time the panel opens; a TikTok
   refusal ("cannot post right now") is shown and the post is not sent.
2. Privacy is a dropdown with **no default**, filled from `privacy_level_options`. Unaudited: only Only me.
3. Comments / Duet / Stitch all off by default, greyed out when the account turns one off. Photos: Comments only.
4. Commercial content toggle → Your brand / Branded content, TikTok's own label and hover text,
   branded content never private.
5. The Music Usage Confirmation declaration (plus the Branded Content Policy when it applies), the
   "can take a few minutes" note, and the video length limit.
6. Publish re-reads `creator_info` and refuses a missing privacy, a level the account lacks, or a video
   longer than it allows.

**Drafts:** "Send it to TikTok as a draft" uses `video.upload` (inbox video init, photo `MEDIA_UPLOAD`).
The post ends at `SEND_TO_USER_INBOX` and shows as *Sent to drafts*. Which networks allow drafts is in
`packages/providers/src/drafts.ts` — only TikTok documents one.

Shot list, once that exists:

1. Sign in → Connected accounts → Connect TikTok → consent screen lists every scope.
2. The account appears with avatar and name (`user.info.basic`, `user.info.profile`).
3. Analytics shows the follower count (`user.info.stats`).
4. Create → video → the TikTok panel: nickname, privacy dropdown, toggles, disclosure, declaration → Publish.
5. Create → another video → "Send it to TikTok as a draft" → open the TikTok app inbox (`video.upload`).
6. The status changes to published (`video.publish`); open the TikTok app to show the post.
7. The post list / link after publish (`video.list`).

Note: unaudited, every post is *Only me* and the account must be private. That is expected in the video.

## 3. Google — verification on project `rocketease`

The shot list is in `docs/provider-apps.md` → *Demo video — the shot list*. Upload as an unlisted YouTube
video; the form needs its link. First, on `brandon@wize.works` (the only test user):

- A YouTube channel with at least one video that has a comment.
- A Business Profile location. (Check the Business Profile API quota first — it has been 0 before.)
- A GA4 property with some data.
- Connect all three in WizeLens before recording, so you know they work. Then disconnect and do it again on camera.

## 4. Meta — App Review (24 permissions)

First: reconnect a Facebook Page and its Instagram business account **in WizeLens**, and have an ad account
the reviewer can see. Meta also asks for test login details for a reviewer — make a separate RocketEase
test user for that; never your own login.

1. Sign in → Connect Facebook → the Facebook Login dialog → pick the Page and Instagram account
   (`pages_show_list`, `instagram_basic`, `business_management`).
2. Create → publish to the Page (`pages_manage_posts`) and to Instagram (`instagram_content_publish`).
3. Inbox → a Page comment → reply (`pages_read_user_content`, `pages_manage_engagement`); an Instagram
   comment → reply (`instagram_manage_comments`).
4. Inbox → a Messenger message and an Instagram DM → reply (`pages_messaging`, `instagram_manage_messages`).
5. Analytics for the Page and the Instagram account (`read_insights`, `instagram_manage_insights`,
   `pages_read_engagement`).
6. Ads → the ad account's results (`ads_read`); a boost that stops at the confirm step, then confirm
   (`ads_management`).
7. `pages_manage_metadata` — show webhook-driven inbox items arriving (a new comment appears without refresh).
