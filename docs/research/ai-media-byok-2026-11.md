# AI media — refocus, and should customers bring their own generator keys?

Researched 2026-11-30. Companions: `generation-competitors-2026.md` (Runway, OpenArt, Creatify,
pricing, complaints), `ai-media-2026.md` (model supply), `docs/media-generation.md` (the pipeline).
Vendor numbers move monthly; recheck before quoting. Facts below carry their source.

---

## 1. What we already have (all behind the `media.generation` beta, absent for everyone else)

| Built | State |
|---|---|
| Registry + routing + mock adapter, `media_job` lineage, reconcile-before-respend, ceiling | Done (12.1) |
| AdPlan, composited type/logo, safe-zone preflight, variants on one axis | Done (12.2) |
| Captions (burn-in), voice-over, consent table for cloned voices/likeness | Done (12.3) |
| Two-pass video assembly, audio mix, rights merge | Done (12.4) |
| C2PA probe + "credential stripped" warning at publish | Done (12.5a) |
| Plan editor, layered acceptance, fal adapter (Kling 2.5, FLUX.2) | Built, not live-verified (12.6) |
| Images in production: Azure gpt-image-2 | Live |
| Video in production: azure-sora-2 | **Retired 2026-10-15.** Kling via fal is the replacement, but `FAL_KEY` is not in the deploy config in git — confirm it in Key Vault, or video is down |
| UGC / avatar ads | **Nothing yet** |

## 2. What the market does

**Social tools default to managed credits.** Vista Social (10 credits/image, top-up bundles),
Predis.ai (UGC avatar video at 200 credits / 8 s), Canva (Veo 3 clips on a shared AI allowance),
Hootsuite (image gen "included, free for a limited time"), SocialBee (gpt-image-1). Buffer, Later,
Sprout: text only. Sources: support.vistasocial.com/hc/en-us/articles/50019827286683,
predis.ai/pricing, hootsuite.com/lp/owlygpt, socialbee.com/social-media-copilot.

**BYOK exists only as an add-on to a managed default.** Publer: optional "connect your own OpenAI
account", billed by OpenAI (publer.com/help/en/article/how-to-connect-my-openai-account-1dmawuf).
Sprinklr: Adobe Firefly with the customer's own client id/secret ("AI using Own Key"). Outside
social: Zapier, Make, Raycast, Cursor, TypingMind — every one keeps a managed path beside it.

**UGC specialists have real APIs.** HeyGen (pay-as-you-go API; **OAuth 2.0 with partner approval**
that bills the user's own HeyGen credits — developers.heygen.com/docs/connecting-your-app-to-heygen-with-oauth-20),
Creatify (API from $99/500 credits), Captions/Mirage (1 credit/s), Synthesia, MakeUGC, Higgsfield.
Creatify's Aurora avatar model is also on fal at $0.10–0.14/s.

**Likeness is policed by the vendor.** HeyGen blocks a digital twin until the person records an
on-camera consent statement (developers.heygen.com/docs/avatar-consent). Synthesia needs written
consent before its STOCK avatars appear in paid ads (synthesia.io/legal/acceptable-use-policy).
ElevenLabs professional clones are own-voice only.

**Labels.** Meta auto-labels from C2PA; TikTok auto-labels from C2PA and has `is_aigc` on photo
posts; YouTube has `status.containsSyntheticMedia`; EU AI Act Art. 50 puts deepfake disclosure on
the deployer since 2026-08-02.

## 3. The BYOK question

### What "enter your generator credentials" really means

| What the customer has | Can we call it? |
|---|---|
| An app subscription (Runway app, Higgsfield app, Midjourney, Creatify plan, Canva) | **Mostly no.** API usage is a separate wallet at Runway, Luma, Higgsfield, Ideogram, Creatify. Midjourney has no official API at all |
| A developer API key (fal, Replicate, OpenAI, Google AI Studio, Runway dev, ElevenLabs) | Yes — pasted key |
| OAuth that bills their own account | Only HeyGen (partner approval), Google Gemini (possible, verification unknown), OpenRouter (text) |

Our buyers are small businesses and agency social managers. Few of them hold developer API keys.

### Pure BYOK — why not

1. **Most customers have nothing to paste.** A subscription to a creative app does not give API access.
2. **Terms risk.** OpenAI "does not support the sharing of API keys" and its Business Terms forbid
   giving a key to a third party (help.openai.com/en/articles/5112595, openai.com/policies/business-terms).
   Other vendors say nothing either way.
3. **Vendor churn lands on each customer.** Sora died 2026-09-24 with no replacement. Behind our
   registry that was one routing edit; under BYOK every Sora customer breaks separately.
4. **Their quota errors look like our bugs.** The support pattern at Make and n8n (429s on the
   customer's own key).
5. **Integration count multiplies** — one adapter per vendor the customer happens to use, instead
   of the few we route through on purpose.

### Pure BYOK — what is genuinely good about it

- Zero cost of goods and no credit pricing to get right.
- No Azure quota ceiling (gpt-image-2 sat at 2 RPM for us).
- Agencies with volume contracts keep their discount.
- **Self-hosted installs need it anyway** — they cannot use our vendor accounts.

### The point that settles it

**The moat does not depend on who pays the vendor.** Brand kit as truth, composited type,
placement preflight, consent gate, C2PA handling, and the publish → measure loop all work the same
whether the job bills us or the customer. So BYOK is a billing option, not a product strategy. Make
it an option on top of a managed default.

## Decision (user, 2026-11-30)

**Managed only, for now.** RocketEase holds the vendor keys and bills credits. Access stays limited
to named organizations through the existing `media.generation` beta grant (`feature_grant`, set on
`/staff`), starting with our own. Customer keys (§4's option) are deferred, not rejected — revisit
with the self-hosted tier or when an agency asks with volume.

## 4. Recommendation — hybrid, managed by default

**Default: managed.** It works with no setup. Credits, with the honesty rules no rival offers
(cost shown before the click, failed jobs never bill, credits do not expire). Few vendor accounts on
our side: Azure (images, voice), fal (Kling, FLUX, Seedance, Aurora — one key, many models), HeyGen
(UGC).

**Option: "Use your own account"** — organization owners only, Settings › AI. Limited to accounts
that cover many models through one integration, so we never chase vendors one by one:

| Account | Why | Auth |
|---|---|---|
| fal | hundreds of image/video models, our adapter exists | pasted key |
| HeyGen | UGC avatars, likeness consent at the vendor | OAuth (needs partner approval) or key |
| Replicate | second breadth source | pasted key |
| Google (Veo/Imagen) | premium video | key; OAuth later |

Not offered: OpenAI keys (terms), Midjourney (no API).

**Engineering shape** (small, because the adapter seam exists):

- `generation_credential` table, per organization, sealed with AES-GCM bound to the row id, exactly
  like provider tokens (`lib/crypto.ts`). Never returned, never logged.
- Adapters take a credential at call time instead of reading env. Env stays the managed key.
- `media_job.billed_to` = `rocketease` | `customer`. A customer-billed job writes no credits; the
  estimate says "billed to your fal account, about $0.56".
- Ceiling still applies, set by the owner, because a runaway loop on their key is still a bill.
- Routing still picks the model, from the models their account can reach.
- Self-hosted reads the same table — the install's own keys.

## 5. A better product than theirs — build order

1. **Video back in production.** Confirm `FAL_KEY`; run one Kling clip live; finish 12.6 live check.
2. **UGC avatar ads.** HeyGen API first (stock avatars), Aurora on fal as the second route. Custom
   twins only with the vendor's consent video AND our `voice` consent record. Check HeyGen's
   paid-ad terms for stock avatars before selling it (Synthesia requires written consent).
3. **Product URL → ad.** Package the existing AdPlan pipeline as one entry: product page or packshot
   in, three placements out, type composited from the brand kit.
4. **Labels set for the customer at publish.** TikTok `is_aigc`, YouTube `containsSyntheticMedia`,
   C2PA kept for Meta. Nobody does this for them today.
5. **The loop.** Which generated hook won, fed back into the next plan. Only a tool that publishes
   and measures can do it.
6. **"Use your own account"** (§4), shipped with the self-hosted tier's needs in mind.

**Do not:** offer pure BYOK, build models, chase a 100-model menu, or accept OpenAI keys.
