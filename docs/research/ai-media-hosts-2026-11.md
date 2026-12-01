# AI media — hosts and models, re-checked 2026-11-30

Updates `docs/media-models.md` §3 and `generation-competitors-2026.md` §8 (both 2026-09-01).
Two independent web passes: one on API hosts, one on models. "(U)" = not confirmed on the vendor's
own page. Prices move monthly; re-read `checkedAt` before trusting any row.

---

## 1. What broke or moved since 2026-09-01

| Change | Effect on us | Source |
|---|---|---|
| Sora API shut 2026-09-24 | `azure-sora-2` route is dead | developers.openai.com/api/docs/deprecations |
| Veo 3.1 previews off the Gemini API 2026-10-22 → Gemini Omni Flash 1.2 (Interactions API) | Veo only on **Vertex** GA `-001`, us-central1 | aistudio.google.com/docs/veo.md; docs.cloud.google.com/vertex-ai/generative-ai/docs/models/veo/3-1-generate |
| Kling 4.0 GA (2026-10-15 to 10-28, sources differ) | Our registry pins **Kling 2.5** — two generations behind | kling.ai/document-api/updates/api.md |
| Seedance 2.5, FLUX 3 (Max is fal-only), Nano Banana 2.1 (half NB2's price), Seedream 5.5, MiniMax H3 | New candidates for every image/video row | bfl.ai/llms.txt; aistudio.google.com/docs/pricing |
| OpenAI direct: `gpt-image-1.5` ends 2026-12-01, `gpt-image-2` ends 2027-02-10 | Our direct `gpt-image-2` fallback has an end date. Azure's own date must be re-read | developers.openai.com/api/docs/deprecations |
| Azure `gpt-image-2` is Global Standard only; US Data Zone offers gpt-image-1.5 and FLUX.2 | Our images may be processed outside the US | learn.microsoft.com/…/models-sold-directly-by-azure-region-availability |
| Azure `tts` / `tts-hd` retire 2026-12-15 | Check what our voice deployment pins | same |
| AWS Nova Reel/Canvas retired 2026-09-30 | Bedrock out | docs.aws.amazon.com/…/model-card-amazon-nova-reel.html |
| BytePlus ModelArk does not serve the US | No direct Seedance for us | docs.byteplus.com/en/docs/ModelArk/availability |
| OpenRouter now does video and images | A new aggregator option | openrouter.ai/blog/announcements/video-generation |
| Runway Aleph ranks 11th of 12 on video editing (AA) | `footage_edit` should move to Omni Flash / Wan 3.0 | artificialanalysis.ai/video/leaderboard/video-editing |

## 2. Hosts compared

| Host | Strength | Weakness | Verdict |
|---|---|---|---|
| **fal** | Widest catalogue, new models first, Kling/Veo at vendor price, per-request USD billing events, SOC 2, $16B valuation (Nov 2026) | No client idempotency key; October price rises (NB +33%, MiniMax ×2) (U, tracker); Seedance ~2× direct; no published region or indemnity; new accounts start at 2 concurrent | **Keep as primary breadth host** |
| **Vertex AI** | Veo 3.1 + Nano Banana at or below fal's price; **Google-signed C2PA + SynthID, IP indemnity on GA models, no training, US region**; output written to our own bucket | Polling only; one more adapter | **Add, direct** — premium video and product stills |
| **Kling direct** | Same price as fal; the only video host with lookup by OUR id (`external_task_id`); signed callbacks | Singapore entity; prepaid, non-refundable | Later, if Kling stays the default video route |
| **Replicate** (Cloudflare) | Kling 4.0 at vendor price, webhooks, data deleted after 1 h | No client-id lookup; incidents 11-16/17 | Backup host, later |
| **Runway API** | One key for Veo, Kling, Seedance, NB, GPT Image | Polling only; marks up older models (Kling 2.5 +71%) | No |
| **Azure Foundry** | gpt-image + TTS, C2PA, Microsoft copyright commitment | No video; gpt-image-2 Global only | Keep for images/voice, fix residency |
| HeyGen API | Avatar 6 / Avatar V, consent enforced by vendor, OAuth | Avatar 6 only direct | **Add, direct** — UGC |
| ElevenLabs API | v4 voice, Music v2 (licensed data), Scribe v3 | Not on aggregators (U) | **Add, direct** — audio |
| Higgsfield, WaveSpeed, BytePlus, Bedrock, Together (video), Krea, Segmind, Eden | — | Training opt-out off by default / Asia entities / no US / retired models / ZDR blocks video / nothing distinctive | No |
| Runware | Client `taskUUID` lookup = our reconcile model | Prices and terms (U) | Revisit |

C2PA: no aggregator documents passing the model's own manifest through. Only Google and Azure sign at
the source. Our `lib/media/c2pa.ts` probe stays the defence.

## 3. Updated routing (proposal — replaces media-models.md §3 once accepted)

| Job | Primary | Host | Alternate | Est. price |
|---|---|---|---|---|
| `product_still` | Nano Banana 2.1 (14 refs, U) | Vertex | MAI-Image-2.7 (Azure, preview) | $0.034/image |
| `scene_still` | Seedream 5.5 | fal | NB 2.1 batch | $0.02–0.035 (U) |
| `typographic_still` | **composite** (unchanged) | ours | GPT Image 2.6 | — |
| `product_motion` | Seedance 2.5 | fal (only US route) | Kling 4.0 | ~$0.15/s Flash 720p to ~$0.57/s 1080p |
| `hero_shot` | Seedance 2.5 | fal | MiniMax H3 (~$0.08/s), Veo 3.1 on Vertex | — |
| `sequence` | Kling 4.0 | fal | Seedance 2.5 | ~$0.16–0.24/s |
| `broll` | MiniMax H3 / HeyGen Video 1 | fal / OpenRouter | Kling 3.0 | ~$0.04–0.08/s |
| `footage_edit` | Gemini Omni Flash 1.2 | Google | Wan 3.0 | ~$0.10/s |
| `performance` (UGC) | HeyGen Avatar 6 / V | HeyGen | Creatify Aurora 2.0 (fal) | $0.05–0.15/s (U) |
| `voiceover` | Eleven v4 | ElevenLabs | Azure TTS (current) | $80 / 1M chars |
| `music` | ElevenLabs Music v2 (licensed data) | ElevenLabs | — | plan-based |
| `transcribe` | Scribe v3 | ElevenLabs | MAI-Transcribe-2 (Azure) | $3.33 / 1,000 min |

No independent leaderboard exists for avatar models; HeyGen is picked on API, consent tooling and
OAuth, not on a ranking.

## 4. Engineering notes

- **fal reconcile gap.** `packages/media/src/fal/index.ts` remembers attempts in process memory, so a
  crash between "fal accepted" and "we saved `request_id`" ends as a hand-resolved job, never a
  double spend. Closing it properly: match fal billing events (endpoint + time window) — needs an
  enterprise org account. Ask fal for enterprise terms in writing (ZDR, US processing, invoicing).
- **Vertex reconcile.** Write each job to a deterministic `gs://…/jobs/<idempotencyKey>/` and check
  for the object before any retry (our design, not Google's documented guarantee).
- **Pins.** Add descriptors for Kling 3.0/4.0, Seedance 2.5, FLUX 3, Seedream 5.5; keep 2.5 until
  the new rows are live-verified.
