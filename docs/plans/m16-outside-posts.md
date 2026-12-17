# M16 — Posts made outside RocketEase

Approved 2026-12-16 (mockup: `images/outside-posts.png`, canvas "RocketEase · Posts made outside RocketEase").

A person often posts straight from a phone. They still want that post's numbers, and the post
itself, in RocketEase. This milestone brings those posts in, read-only, on every network that
lets an app read them. TikTok is first, because its review needs `video.list` used for real.

## What it does

- Each connected account has a switch, **Posts made outside RocketEase**, on by default.
- The first check looks back 90 days (or 30 days, or "from today on"). Later checks re-read the
  last 30 days, so totals and pictures stay fresh.
- A found post is a content item with `origin = "network_app"`, one **published** variant and its
  `remote_publication`. Posts, the Calendar, the Grid, Analytics and Reports read it with no
  special path. "All" in Posts is still the sum of the tabs: a found post counts in Published.
- RocketEase never edits, moves, schedules, deletes or reposts a found post. Its page has no Edit;
  it offers **Open on TikTok**, **Add to campaign** and **Use in a new post** (a new draft with the
  caption). Evergreen recycling skips found posts: we hold none of their media.

## How

| Piece | Where |
|---|---|
| Adapter contract: `listRecentPosts(cred, channel, { since, day })` → `RecentPost[]` (newest first, lifetime totals as facts) | `packages/providers/src/outside/` |
| Which networks can, and why the rest cannot | `OUTSIDE_POSTS` (`outside/coverage.ts`) |
| TikTok: `POST /v2/video/list/`, 20 a page, ms cursor, at most 10 pages a check | `tiktok/recent.ts` |
| The account's choice (`channel.settings.outsidePosts`), how far back to list | `lib/outside/settings.ts` |
| Known / claimed / new, by remote id, then caption + 15 minutes | `lib/outside/match.ts` |
| Writes (one transaction per post; unique remote publication = no doubles) | `lib/outside/store.ts` |
| The check, run inside `insights.ingest` so totals land in the same run; failures go on the `posts.outside` sync cursor and never stop insights | `lib/outside/import.ts` |
| Pictures: copied to our storage (TikTok's link lasts 6 hours) | `lib/outside/cover.ts` |

**Claiming.** A TikTok "Only me" post keeps its `publish_id`, not the video id. If the list shows a
video with the same caption within 15 minutes of one of our posts whose id is not in the list, it
is that post: the variant and its remote publication get the real id (its totals start to flow),
and nothing is imported.

**Totals.** The list's own counts (views, likes, comments, shares) are recorded as post facts on
the day of the check, so a found post older than the insights window still has numbers. A number
the network does not share shows as "Not shared by TikTok", never 0.

## Order

| # | Network | Status |
|---|---|---|
| 16.1 | TikTok (`video.list`; public videos only, per TikTok's docs) | ✅ 2026-12-16 |
| 16.2 | Instagram, Facebook Page, Threads | Next |
| 16.3 | LinkedIn Page, YouTube, Pinterest, Bluesky, Business Profile | Next |
| — | LinkedIn member profile | No: `r_member_social` is for approved partners only |
| — | X | Not now: every read is billed |

Each "Next" row is checked against that network's own docs when it is built.

## Open

- TikTok says the list holds "public" videos. Whether a private account's posts come back is
  checked live on @wizeworks (2026-12-16 follow-up).
- Analytics has the "Made in" note on Top posts; a Made-in filter there is not built yet.
