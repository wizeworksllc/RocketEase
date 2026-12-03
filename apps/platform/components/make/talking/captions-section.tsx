"use client";

/*
 * Step 4: captions. On or off, a style, a position and a size. Every
 * position sits inside the Reels safe zone, so captions can't land under the
 * app's buttons; the preview draws that zone so a person can see why.
 */
import { Switch } from "@wizeworks/silicaui-react";
import { CANVAS_SPECS } from "@/lib/media/canvas/specs";
import { CAPTION_LABELS } from "@/lib/media/captions/look";
import { CAPTION_POSITIONS, CAPTION_SIZES, CAPTION_STYLES, type CaptionLook, type CaptionStyleKey } from "@/lib/media/plan/types";
import { Choice } from "../choice";
import type { TalkingState } from "./use-talking";

const SAFE = CANVAS_SPECS.meta_reels_9x16.safeZone;
const FALLBACK = "your words show up here";

/** The first words of this script, so the preview shows the business's own words. */
function sampleOf(state: TalkingState): string {
  const first = state.lines.find((l) => l.speaker === "presenter" && l.text.trim())?.text.trim() ?? "";
  // The first phrase reads like a real caption; a cut at five words ends mid-thought.
  const phrase = first.split(/(?<=[.,!?;:—])\s/)[0]!.split(/\s+/);
  const words = phrase.length >= 2 && phrase.length <= 6 ? phrase : first.split(/\s+/).slice(0, 4);
  return words.length >= 2 ? words.join(" ") : FALLBACK;
}
const FONT = { small: "text-xs", medium: "text-sm", large: "text-base" } as const;

function Sample({ style, text }: { style: CaptionStyleKey; text: string }) {
  if (style === "bold") return <span className="font-extrabold uppercase">{text}</span>;
  if (style === "clean") return <span className="rounded-field bg-neutral/70 px-1.5 py-0.5">{text}</span>;
  const [head, word, ...rest] = text.split(" ");
  return <span className="font-bold">{head} <span className="rounded-field bg-base-100 px-1 text-base-content">{word}</span> {rest.join(" ")}</span>;
}

function Preview({ look, portraitUrl, text }: { look: CaptionLook; portraitUrl: string | null; text: string }) {
  const place: React.CSSProperties = look.position === "top" ? { top: `${SAFE.top * 100}%` } : look.position === "bottom" ? { bottom: `${SAFE.bottom * 100}%` } : { top: "50%", transform: "translateY(-50%)" };
  return (
    <figure className="flex shrink-0 flex-col items-center gap-1.5">
      <div className="relative aspect-9/16 w-40 overflow-hidden rounded-box bg-neutral">
        {portraitUrl && <img src={portraitUrl} alt="" className="h-full w-full object-cover opacity-85" />}
        <span aria-hidden="true" className="absolute inset-x-0 top-0 border-b border-dashed border-base-100/80" style={{ height: `${SAFE.top * 100}%` }} />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 border-t border-dashed border-base-100/80" style={{ height: `${SAFE.bottom * 100}%` }} />
        <span className={`absolute inset-x-3 text-center leading-tight text-neutral-content drop-shadow ${FONT[look.size]}`} style={place}><Sample style={look.style} text={text} /></span>
      </div>
      <figcaption className="text-xs text-secondary">Dashed: where the app&apos;s buttons sit</figcaption>
    </figure>
  );
}

export function CaptionsSection({ state, portraitUrl }: { state: TalkingState; portraitUrl: string | null }) {
  const { captions, setCaptions, rendering } = state;
  const text = sampleOf(state);
  const set = (patch: Partial<CaptionLook>) => setCaptions({ ...captions, look: { ...captions.look, ...patch } });
  return (
    <section aria-labelledby="mk-captions" className="flex flex-wrap items-start gap-6 rounded-box border border-base-300 p-5">
      <div className="flex min-w-0 flex-1 basis-80 flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 id="mk-captions" className="text-base font-semibold">4. Captions</h2>
          <label className="flex items-center gap-2 text-sm font-semibold">{captions.on ? "On" : "Off"}<Switch checked={captions.on} disabled={rendering} onCheckedChange={(on: boolean) => setCaptions({ ...captions, on })} aria-label="Captions" /></label>
        </div>
        {captions.on ? (
          <>
            <div role="radiogroup" aria-label="Caption style" className="grid grid-cols-3 gap-2">
              {CAPTION_STYLES.map((s) => (
                <button key={s} type="button" role="radio" aria-checked={captions.look.style === s} disabled={rendering} onClick={() => set({ style: s })} className={`flex flex-col items-center gap-1 rounded-box bg-neutral px-2 py-3 text-sm text-neutral-content ${captions.look.style === s ? "ring-2 ring-neutral ring-offset-2" : "opacity-80 hover:opacity-100"}`}>
                  <Sample style={s} text={text} />
                  <span className="text-xs opacity-80">{CAPTION_LABELS.styles[s]}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-5">
              <Choice label="Position" value={captions.look.position} disabled={rendering} options={CAPTION_POSITIONS.map((p) => ({ value: p, label: CAPTION_LABELS.positions[p] }))} onChange={(v) => set({ position: v as CaptionLook["position"] })} />
              <Choice label="Size" value={captions.look.size} disabled={rendering} options={CAPTION_SIZES.map((p) => ({ value: p, label: CAPTION_LABELS.sizes[p] }))} onChange={(v) => set({ size: v as CaptionLook["size"] })} />
            </div>
            <p className="text-sm text-secondary">In your brand font. Every position stays clear of the buttons on Reels, TikTok and Shorts.</p>
          </>
        ) : (
          <p className="text-sm text-secondary">No words on the video. Anyone watching with the sound off sees only the face.</p>
        )}
      </div>
      {captions.on && <Preview look={captions.look} portraitUrl={portraitUrl} text={text} />}
    </section>
  );
}
