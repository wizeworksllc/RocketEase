# App review videos — the recording script

Read this while you record. Each provider has its own script. Do the steps in order.

- **Do** is what you click.
- **Say** is what you say out loud, or type as a caption in the edit. Say it in your own words.
- **Shows** is the permission the step proves. Put it in the caption. A reviewer checks every
  permission against the video. A permission you do not show is a reason to refuse it.

## Set up once, before any video

1. Use Chrome, one window, English, at 1080p. Close every other tab.
2. Hide bookmarks (`Ctrl+Shift+B`). Close email and chat apps. Nothing private on screen.
3. Keep the address bar in view the whole time. It must read `https://app.rocketease.com/...`.
4. Start recording: `Win+Shift+R` (Snipping Tool). Drag a box around the Chrome window.
5. Stop with the stop button in the Snipping Tool bar. The MP4 goes to `Videos\Screen Recordings`.
6. Trim and add captions in Clipchamp (built into Windows).
7. Sign in and give consent ON CAMERA. Never cut away from a consent screen.
8. Write down the time of each step as you go (the "At" column). Some forms ask for it.

If a step fails, stop. Fix it. Record that provider again from the start.

## Which video, in what order

| # | Provider | Can you record it now? | What must exist first |
|---|---|---|---|
| 1 | LinkedIn | **Yes** | Nothing. |
| 2 | TikTok | **Yes** | A test video file on your PC. The TikTok account set to private. |
| 3 | Meta (Facebook, Instagram, ads) | **No** | See "Ready first" in section 3. |
| 4 | Threads | **Yes** | @wize.works is connected (2026-12-15). A reply from a second account. |
| 5 | Google (sign-in, YouTube, Business Profile, GA4) | **No** | See "Ready first" in section 5. |
| 6 | TikTok for Business (comments) | **Yes**, as a prototype | Section 7. Goes on the Accounts API Access Application Form. |
| — | Pinterest | **No** | Trial access was **denied** (found 2026-12-15). Apply again first. Script in section 6. |

X and Bluesky need no video. X is not set up (it needs a paid plan). Bluesky has no app review.

## One session, many clips

Record every section in one sitting, but **stop and start a new recording for each section**. Each
form wants its own file. Order: 1 LinkedIn → 4 Threads → 7 TikTok for Business → 2 TikTok → 3 Meta →
5 Google. The first three need nothing new. Do the "Ready first" lists for 3 and 5 the day before.

---

## 1. LinkedIn — Standard Tier

App: *RocketEase Community Management*, app id `263545132`. The video goes on the Community
Management API access request for Standard Tier.

**Ready first:** You are an admin of the WizeWorks LinkedIn Page. The Page has one post with a comment.

| # | Do | Say | Shows | At |
|---|---|---|---|---|
| 1 | Open `https://app.rocketease.com`. Sign in. Open the WizeLens workspace. | "This is RocketEase, a tool to plan and publish posts for a business." | — | |
| 2 | **Connected accounts** → **Connect account** → LinkedIn. | "I connect the company's LinkedIn Page." | — | |
| 3 | On the LinkedIn screen, stop for 3 seconds. Read the list. Click **Allow**. | "LinkedIn asks for these permissions. I allow them." | `r_basicprofile` | |
| 4 | On **Choose accounts**, pick the WizeWorks Page. Finish. | "I pick the Page. I am an admin of it." | `rw_organization_admin` | |
| 5 | **Create** → type a short post → pick WizeWorks → **Publish now**. | "I write a post and publish it to the Page." | `w_organization_social` | |
| 6 | Open the post. Click the link to it on LinkedIn. Show it live. Come back. | "The post is live on the Page." | `r_organization_social` | |
| 7 | **Analytics** → pick the WizeWorks Page. Show followers and post results. | "RocketEase shows how the Page's posts did." | `rw_organization_admin`, `r_organization_social` | |
| 8 | **Inbox** → open the comment on the Page's post. Type a reply → **Send**. | "Comments on the Page come into one inbox. I reply here." | `r_organization_social_feed`, `w_organization_social_feed` | |
| 9 | Open the post on LinkedIn. Show the reply under the comment. | "The reply is on LinkedIn." | `w_organization_social_feed` | |

Do not show or mention `w_member_social` posting to a personal profile. We do not ask LinkedIn to review it.

---

## 2. TikTok — Content Posting API (Direct Post audit)

App: *RocketEase*, app `7679511401195653138`. The video goes on the app review form, under
*Products → Content Posting API*.

**Ready first:**

- The TikTok account is **private**. Until the audit passes, TikTok only lets us post to a private account.
- A short MP4 (under 60 seconds) and one JPEG photo on your PC.
- The TikTok app open on your phone, signed in to the same account.
- Every post will say *Only me*. That is correct before the audit. Say so in the video.

| # | Do | Say | Shows | At |
|---|---|---|---|---|
| 1 | Open `https://app.rocketease.com`. Sign in. Open the WizeLens workspace. | "This is RocketEase. A business plans and publishes posts here." | — | |
| 2 | **Connected accounts** → **Connect account** → TikTok. | "I connect my TikTok account." | — | |
| 3 | On the TikTok screen, stop for 3 seconds on the list. Click to authorize. | "TikTok lists what RocketEase can do. I agree." | all scopes | |
| 4 | Show the new account row: avatar and name. | "RocketEase shows my TikTok name and picture." | `user.info.basic`, `user.info.profile` | |
| 5 | **Analytics** → pick the TikTok account. Show follower and video counts. | "RocketEase reads my follower and video counts." | `user.info.stats` | |
| 6 | **Create** → add the MP4 → pick the TikTok account. Scroll to the TikTok panel. | "TikTok has its own settings for each post." | — | |
| 7 | Point at the nickname at the top of the panel. | "This is the account the post goes to. It is read fresh from TikTok." | `user.info.basic` | |
| 8 | Open the privacy list. Show it has no choice yet. Pick **Only me**. | "There is no default. I must pick who can see it." | `video.publish` | |
| 9 | Point at Comments, Duet and Stitch. They are all off. Turn Comments on. | "Interactions are off until I turn them on." | `video.publish` | |
| 10 | Turn on the commercial content switch. Show *Your brand* and *Branded content*. Turn it off again. | "If the post promotes something, I must say so here." | `video.publish` | |
| 11 | Point at the Music Usage Confirmation line and the "can take a few minutes" note. | "Posting means I agree to TikTok's Music Usage Confirmation." | `video.publish` | |
| 12 | Click **Publish now**. Wait for the status to change to published. | "RocketEase sends the video straight to my profile." | `video.publish` | |
| 13 | On your phone, open your TikTok profile. Hold the phone to the camera, or show it with phone screen mirroring. | "The video is on my profile, set to Only me." | `video.publish` | |
| 14 | Back in RocketEase, open the post. Show the link and the published result. | "RocketEase finds the post on TikTok and links to it." | `video.list` | |
| 15 | **Create** → add the photo → TikTok → turn on **Send it to TikTok as a draft** → **Publish now**. | "I can also send a post to TikTok as a draft, to finish in the app." | `video.upload` | |
| 16 | Show the post status: *Sent to drafts*. | "RocketEase says it went to drafts, not that it is live." | `video.upload` | |
| 17 | On your phone, open the TikTok inbox. Show the draft notice. | "TikTok tells me the draft is ready. I finish it in the TikTok app." | `video.upload` | |

If TikTok shows "cannot post right now" in the panel, stop. That is TikTok refusing the account for the day.

---

## 3. Meta — App Review (Facebook, Instagram, Messenger, ads)

App: *RocketEase*, App ID `1488577546410666`. Meta's form asks for a video for each permission.
Upload this one video to each. Type that permission's time ("At") in the notes box next to it.

**Ready first:**

- A Facebook Page you admin, with an Instagram business account linked to it. Both connected in WizeLens.
- One comment on a Page post. One comment on an Instagram post.
- One Messenger message to the Page. One Instagram DM to the account. Send them from a second person's account.
- An ad account the reviewer can see, with one finished campaign.
- A separate RocketEase test login for the reviewer. Never your own login.
- Before recording: disconnect the Page and Instagram, so you can connect them again on camera.

| # | Do | Say | Shows | At |
|---|---|---|---|---|
| 1 | Open `https://app.rocketease.com`. Sign in. Open the workspace. | "This is RocketEase, a tool for a business to run its own social accounts." | — | |
| 2 | **Connected accounts** → **Connect account** → Facebook. | "I connect my Facebook Page and Instagram account." | — | |
| 3 | In the Facebook Login box, stop on each screen. Pick the Page, the Instagram account and the business. Click through. | "I choose which Page, Instagram account and business RocketEase can use." | `pages_show_list`, `instagram_basic`, `business_management` | |
| 4 | On **Choose accounts**, pick the Page and the Instagram account. Finish. | "Both accounts are now in RocketEase." | `pages_show_list`, `instagram_basic` | |
| 5 | **Create** → text and a photo → pick the Page → **Publish now**. Open it on Facebook. | "I publish a post to my Page." | `pages_manage_posts` | |
| 6 | **Create** → a photo → pick Instagram → **Publish now**. Open it on Instagram. | "I publish a photo to Instagram." | `instagram_content_publish` | |
| 7 | **Inbox** → the Page comment. Show the comment. | "Comments on my Page come into the inbox." | `pages_read_user_content`, `pages_read_engagement` | |
| 8 | Type a reply → **Send**. Click **Hide** on the comment, then **Show again**. | "I reply to the comment. I can also hide a comment." | `pages_manage_engagement` | |
| 9 | **Inbox** → the Instagram comment → reply → **Send**. | "I reply to an Instagram comment." | `instagram_manage_comments` | |
| 10 | **Inbox** → the Messenger message → reply → **Send**. | "I answer a Messenger message to my Page." | `pages_messaging` | |
| 11 | **Inbox** → the Instagram DM → reply → **Send**. | "I answer an Instagram direct message." | `instagram_manage_messages` | |
| 12 | From the second account, add a new comment on the Page post. Show it appear in **Inbox** without a reload. | "New comments arrive by themselves. RocketEase gets them from Meta's webhooks." | `pages_manage_metadata` | |
| 13 | **Analytics** → the Page. Show reach and engagement. | "RocketEase shows how my Page is doing." | `read_insights`, `pages_read_engagement` | |
| 14 | **Analytics** → the Instagram account. Show reach and followers. | "RocketEase shows how my Instagram account is doing." | `instagram_manage_insights` | |
| 15 | **Campaigns** → open a campaign → **Ads**. Show the ad account's results. | "I see what my ads spent and what they got back." | `ads_read` | |
| 16 | On a published post, click **Promote**. Fill it in. Leave **Create paused (recommended)**. Click **Review & confirm**. | "I can promote a post. Nothing is made or spent until I confirm." | `ads_management` | |
| 17 | Read the summary on screen. Click **Confirm (paused)**. Show the paused ad in the ad account. | "The ad is made paused. No money is spent until I switch it on." | `ads_management` | |

---

## 4. Threads — App Review

App: *Threads*, App ID `1558790839312850` (a separate Meta app). Same form style as Meta: upload
the video to each permission and type its time.

**Ready first:** The app secret in Key Vault (`THREADS_APP_SECRET`). A Threads profile with one
post that has a reply from a second account.

| # | Do | Say | Shows | At |
|---|---|---|---|---|
| 1 | Open `https://app.rocketease.com`. Sign in. Open the workspace. | "This is RocketEase." | — | |
| 2 | **Connected accounts** → **Connect account** → Threads. Stop on the consent screen. Allow. | "I connect my Threads profile." | `threads_basic` | |
| 3 | Show the new account row with name and picture. | "RocketEase shows my Threads profile." | `threads_basic` | |
| 4 | **Create** → text → pick Threads → **Publish now**. Open it on Threads. | "I publish a post to Threads." | `threads_content_publish` | |
| 5 | **Inbox** → the reply on the Threads post. | "Replies to my posts come into the inbox." | `threads_read_replies` | |
| 6 | Type an answer → **Send**. Then click **Hide** on the reply, and **Show again**. | "I answer a reply. I can also hide one." | `threads_manage_replies` | |
| 7 | **Analytics** → the Threads profile. Show views and likes. | "RocketEase shows how my Threads posts did." | `threads_manage_insights` | |
| 8 | **Analytics** → **Listening** → add a term → run it. Show the results. | "I search public Threads posts for my brand's name." | `threads_keyword_search` | |

---

## 5. Google — verification (project `rocketease`)

Google wants **both** of its sign-in clients in the video: `rocketease-web` (sign in with Google)
and `rocketease-providers` (YouTube, Business Profile, GA4). Upload the video to YouTube as
**Unlisted**. Paste that link in the *YouTube link* box on the verification form.

**Ready first:**

- Record as `brandon@wize.works`. It is the only test user Google allows right now.
- A YouTube channel with one video that has a comment.
- A Business Profile location. Check the Business Profile API quota first. It has been 0 before.
- A GA4 property with some data.
- Connect all three once to check they work. Then disconnect them, so you can connect again on camera.

**Do not skip the "Google hasn't verified this app" screen.** Google says it must be in the video.

| # | Do | Say | Shows | At |
|---|---|---|---|---|
| 1 | Open `https://app.rocketease.com`. Signed out. | "This is RocketEase on its own domain." | — | |
| 2 | Click sign in with Google. Show the warning screen. Continue. Show the consent screen. Allow. | "I sign in with Google. This is the rocketease-web client." | sign-in (`openid`, `email`, `profile`) | |
| 3 | Open the workspace. **Connected accounts** → **Connect account** → YouTube. | "Now I connect my YouTube channel. This is the rocketease-providers client." | — | |
| 4 | Show the warning screen. Continue. Stop on the consent list for 3 seconds. Allow. | "Google lists what RocketEase asks for. I allow it." | all YouTube scopes | |
| 5 | On **Choose accounts**, show the channel list. Pick the channel. | "RocketEase lists the channels I own. I pick one." | `youtube.readonly` | |
| 6 | **Create** → add a video → pick YouTube → **Publish now**. Open it on YouTube. | "I publish a video to my channel." | `youtube.upload` | |
| 7 | **Inbox** → the comment on the video → type a reply → **Send**. Show it on YouTube. | "Comments come into the inbox. I reply from here." | `youtube.force-ssl` | |
| 8 | **Analytics** → the YouTube channel. Show views. | "RocketEase shows how my videos did." | `yt-analytics.readonly` | |
| 9 | **Connected accounts** → **Connect account** → Google Business Profile. Allow. Pick the location. | "I connect my business's Google listing." | `business.manage` | |
| 10 | **Create** → a short update → pick the location → **Publish now**. Show it on Google. | "I post an update to my business listing." | `business.manage` | |
| 11 | **Settings** → **Tracking** → connect Google Analytics. Allow. Pick the property. | "I connect my website's Google Analytics, read only." | `analytics.readonly` | |
| 12 | **Analytics** → show a report with site conversions from GA4. | "RocketEase shows which posts sent people to my site." | `analytics.readonly` | |

---

## 6. Pinterest — Standard access (later)

App: *WizeWorks RocketEase*, App id `1606292`. Record this only after Pinterest grants trial
access and the app secret is in Key Vault.

**Ready first:** A Pinterest business account with one board.

| # | Do | Say | Shows | At |
|---|---|---|---|---|
| 1 | Open `https://app.rocketease.com`. Sign in. Open the workspace. | "This is RocketEase." | — | |
| 2 | **Connected accounts** → **Connect account** → Pinterest. Stop on the consent screen. Allow. | "I connect my Pinterest account." | `user_accounts:read` | |
| 3 | Show the account row with name and picture. | "RocketEase shows my Pinterest account." | `user_accounts:read` | |
| 4 | **Create** → a photo → pick Pinterest → pick a board → **Publish now**. Open the Pin. | "I publish a Pin to one of my boards." | `pins:write`, `boards:read` | |
| 5 | Open the post. Show the link to the Pin. | "RocketEase finds the Pin and links to it." | `pins:read` | |

---

## 7. TikTok for Business — Accounts API (prototype)

For the *Accounts API Access Application Form* (TikTok API for Business). RocketEase cannot read
TikTok comments yet — that needs this approval — so TikTok accepts a **prototype**: show the same
flow on a network that works today, and say so plainly. Never imply TikTok comments already work.

**Ready first:** Threads (or Facebook) connected, with one reply on a post from a second account.

| # | Do | Say | Shows | At |
|---|---|---|---|---|
| 1 | Open `https://app.rocketease.com`. Sign in. Open the workspace. | "This is RocketEase. A business manages its own social accounts here." | — | |
| 2 | **Connected accounts** → point at the TikTok row and its "Comments" line. | "TikTok is connected for posting. Reading comments needs the Accounts API, which is what we are asking for." | — | |
| 3 | **Inbox** → open the reply on the Threads post. | "This is how comments work today on Threads. TikTok comments will land in the same inbox." | `/business/comment/list/` | |
| 4 | Type a reply → **Send**. Show it on Threads. | "A person on the team writes and sends every reply. Nothing is posted by itself." | `/business/comment/reply/create/` | |
| 5 | Click **Hide** on the reply, then **Show again**. | "The team can hide an abusive comment." | `/business/comment/hide/` | |
| 6 | **Analytics** → the TikTok account. Show the follower and video counts. | "With the Accounts API we also show daily results for the account and its videos." | `/business/get/` | |
