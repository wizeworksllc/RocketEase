# M15 — Music on posts

Approved mockup (2026-12-01): https://claude.ai/artifact/GBy1pBEQcanYVSecUCu9a5 — Create post's
Music box, the "Choose music" picker (two tabs), and the photo-post choice.

## The finding that shapes it

The networks' own music cannot follow a post anywhere else, and mostly cannot be reached at all:

| Network | What an app can do | Source |
|---|---|---|
| Instagram Reels | Search Instagram's audio (`GET /ig_audio`) and attach one with `audio_configuration` on the REELS container. Facebook Login only, not Instagram Login. Launched 2026-06-01. | developers.facebook.com/docs/instagram-platform/content-publishing/audio-api |
| TikTok photo posts | `post_info.auto_add_music` (DIRECT_POST only): TikTok picks the song. No way to choose one. | developers.tiktok.com/doc/content-posting-api-reference-photo-post |
| TikTok video, everyone else | Nothing. | same pages, read 2026-12-01 |

So the only music that plays on every network is music **we mix into the file**. That needs a
licence that lets us pass tracks to our customers — a *platform* licence. Consumer stock plans
(Envato Elements, Uppbeat) forbid exactly that; Elgato removed its library on 2025-11-15.

**Vendor: Epidemic Sound API.** Sub-licensing to end users without their own account, and
safelisting with YouTube/Meta/TikTok, are Scale-plan features. We build on the FREE tier, which
cannot go live: the beta grant stays closed until a paid plan exists.

## Free-tier economics (developers.epidemicsound.com, read 2026-12-01)

- 25,000 one-time credits. Stream (preview) = 100 per call, download = 1,000 per call, **repeats
  charged**. Search, browse and metadata are free but count toward 1,500 requests/day.
- Therefore: a preview URL (24 h) is cached per track and shared by every user; a downloaded track
  is stored ONCE in our storage and reused by every post; the picker never preloads previews.
- Out of credits = HTTP 402 → shown as "Music is paused: the test allowance is used up", never as an
  empty catalogue.

## Shape

- `lib/music/` — `MusicCatalog` contract (search, moods, preview, licensed file), `epidemic.ts`,
  `mock.ts` (real decodable audio, zero spend), chosen from configuration alone
  (`EPIDEMIC_API_KEY` set → Epidemic; mock when `PROVIDERS_ENABLE_MOCK=1`; otherwise off with a reason).
- The choice lives on the post (`MusicChoice`): `{ kind: "library", trackId, startMs, musicVolume,
  videoVolume }` or `{ kind: "instagram", audioId, … }`. Titles are re-read from the catalogue,
  because the caching policy allows 60 minutes.
- The mix is a `media.*` job on the media worker: the stored track, trimmed from `startMs` to the
  video's probed length, under the video's own sound, to −14 LUFS. Output is a derived asset whose
  rights inherit the narrowest of video + track (`rights-merge`). Publishing uses the mixed file.
- Usage is reported to Epidemic on publish (`POST /v0/usage`, EXPORTED, per network).
- Instagram sounds: Reels only, attached at publish; other networks get the video without music,
  and the screen says so before anyone schedules.
- Photo posts: TikTok's `auto_add_music` toggle. (Photos → short video with music: second stage.)

## Stages

1. Catalogue + picker + saved choice (mock and Epidemic). ✅ 2026-12-01
2. Mix job + publish uses the mixed file + usage report. ✅ 2026-12-01
   Credits: one `ai_usage` row (kind `music`) per mix, priced by `music-track` in
   `AI_MEDIA_CREDIT_RATES_JSON`. Unset = "Music price isn't set yet" and nothing charged.
   Previews are never charged to the customer; a reschedule reuses the mix.
   Decided 2026-12-02 (Brandon): one stored download serves every customer until Epidemic says it
   may not — nothing it publishes forbids it. `MUSIC_SHARED_DOWNLOADS=false` switches to one copy
   per organization with no other change. Each download's price is recorded
   (`MUSIC_DOWNLOAD_COST_USD`) and "Our spend" shows songs bought against mixes made.
3. Instagram sounds tab + `audio_configuration`; TikTok `auto_add_music`. ✅ 2026-12-02
   `lib/music/plan.ts` decides per network. Instagram: `GET /ig_audio` (audio_type=music,
   user_id, search_query; trending with no term) as the Facebook Login user token; the REELS
   container takes `audio_configuration={audio_id, audio_volume, video_volume}` (1–100, no start
   point). The IG User Media reference does not list `audio_configuration` yet, only the audio-api
   page does — first live publish confirms it. TikTok: `post_info.auto_add_music`, DIRECT_POST only.
4. Photos → short video with music. ✅ 2026-12-02 — `slideshow.ts`: each photo holds whole beats
   near 3 s (3 s flat with no tempo), fitted in 1080×1920 on black, then the normal mix. Channels
   that take no video (Business Profile) get the photos alone, and Create says so.
