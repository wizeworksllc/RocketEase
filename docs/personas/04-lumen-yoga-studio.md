# P04 — Hana Sato · Lumen Yoga Studio

**Version:** 1.0
**Author:** Claude (persona round 1)
**Last Updated:** 2026-12-02

**Status:** done (2026-12-02)
**Run:** 1 — desktop 1440 and phone 390, mock media vendors, stand-in grant and usage rows
**Customer type:** AI media maker + insights-heavy marketer — **the conditions persona**

## Account

| Field | Value |
| --- | --- |
| Email | `hana.sato+pt@example.com` |
| Password | `Persona-pass-2026!` |
| Organization | Lumen Yoga Studio |
| Workspace | Lumen Yoga Studio |

## The person

Hana Sato, 34, she/her. Owns a yoga studio with 3 teachers and 420 members. Runs a
small ad budget ($600/month) and wants short videos every week.

**Technical level.** Medium. Uses Canva and CapCut, reads her Instagram insights weekly.

**What she is nervous about.** Spending money (credits) on a video that comes out wrong,
and numbers she cannot trust.

**What made her look today.** "Make a talking video with my face" for the New Year intro offer.

## The business

- Intro offer: `New Year, new practice — 3 weeks unlimited for $59.00 (normally $89.00).`
- Campaign: "January Intro Offer", Jan 1–31.
- **Inconvenient:** AI credits are capped per month; she will hit the limit.

## The deliverable

| Item | What it must have |
| --- | --- |
| Picture | Made with AI, used in a post |
| Talking video | Ready-made face, a 3-line script, end card from her brand |
| Campaign | "January Intro Offer" holding the posts |
| Insights | Analytics overview, recommendations, listening — all readable, no broken layout |
| Conditions | Credit limit raise works; password reset works; 2FA on and back off |

---

## The run

### Act 1 — Sign up, brand kit with a logo and colours
**Done when:** Brand › Visual identity shows her logo and palette.

### Act 2 — Make a picture with AI and use it in a post
**Done when:** the picture opens in Create attached, credits shown before and charged after match.

### Act 3 — Make a talking video
Ready-made face, 3 lines, end card. **Done when:** the video plays with captions and end card.

### Act 4 — The thing that goes wrong: one line is wrong
She fixes line 2 and makes it again. **Done when:** only line 2 is re-made (credits prove it).

### Act 5 — Campaign
**Done when:** the campaign shows its posts and its dates.

### Act 6 — Insights deep dive
Analytics (all cards), Recommendations, Listening, Reports. **Done when:** every card is full
and readable at 1440 and 390; every missing number says why.

### Act 7 — Hit the credit cap
**Done when:** the refusal opens the raise window, the raise works, the job runs.

### Act 8 — Account conditions
Forgot password from the sign-in page (Mailpit), 2FA on/off. **Done when:** both work end to end.

## What only this persona proves

AI media, credits at the cap, and insights under real scrutiny.

## Standing checks

**Wrong moves.** Click "Make" twice. Close the video window mid-make. Upload a 40 MB logo.
**Reload and deep link.** Reload the talking video page while it is making.
**Dates.** Campaign end Jan 31 23:59; analytics range crossing a month end.
**Credits and numbers at the edges.** Credits before vs after each job; percentage change vs two periods by hand.
**The other side.** Her video is used in a post and is findable in Media.
**Without a mouse.** Make a picture by keyboard only.
**Somebody else's data.** Open P03's report id; search Media for "Tacoma".

## Verification

| | Result |
| --- | --- |
| Acts completed | 8 of 8 |
| Issues filed | 10 — [025](issues/025-picture-estimate-never-priced.md) to [034](issues/034-media-page-layout.md) |
| Issues fixed and confirmed | 10 of 10 |
| **Not checked** | "Write it" (AI script: no text model here); a listening query with results (no searchable network connected); real-vendor clip lengths (mock clips are a fixed 2 s, so the estimate ran above the charge); a 40 MB logo upload; closing the window mid-make; an analytics range across a month end |

## Run log

- **Stand-ins** — operator grant `media.generation` (state `enabled`) for the Lumen org; one `ai_usage` row `pt-standin-cap-1` (450 credits) so Act 7 could reach the cap. Both are test set-up, not product behaviour.
- **Act 1** — brand kit with logo and palette; the brand page cards fill their rows.
- **Act 2** — picture estimate said "not priced yet" → #025. "Use in a post" before the file was ready opened an empty post → #026. Post 7387ab24 now has the picture and alt text, scheduled Jan 2 9:00.
- **Act 3** — Maya, three lines, captions, end card. Another brand's sample words, a 14 s label on a 6 s file, a CTA promise with no CTA → #027. File names and 15 part files in Media → #028.
- **Act 4** — changed line 2: one voice job and one clip job, nothing else re-made.
- **Act 5** — "January Intro Offer", Jan 1–31 2027, $300, two posts; ISO dates, ids and a browser confirm → #029.
- **Act 6** — Analytics fine at both widths; Recommendations, Listening, Reports and the scorecard reworded and re-laid → #030.
- **Act 7** — the warning showed before the click (needs 73, 49 left); raised by 100 in one window, audit `ai.limit_raised`, the video started. A second "included" number → #031.
- **Act 8** — "Forgot password?" was a dead end → #032; reset through Mailpit now works and a reused link is refused. Two-factor on, sign-in with a code, off; badge lagged → #033.
- **Standing checks** — double-click Make: one job. Reload while making: still "Making your picture". Another workspace's id, report download, talking video and picture job: own Home, 404, 404 and an empty maker. Media search "yoga" 7 files, "Tacoma" nothing. Keyboard-only picture: 24 Tabs to the brief (or Skip to content), focus now lands on "Use in a post". Media layout and scan wording → #034.
