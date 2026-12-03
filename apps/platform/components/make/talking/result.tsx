"use client";

/*
 * The video is ready. Watch it; then "Use in a post" opens Create post with
 * it attached, or change something and make it again (only changed lines
 * are made again).
 */
import Link from "next/link";
import { Button } from "@wizeworks/silicaui-react";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { CAPTION_LABELS } from "@/lib/media/captions/look";
import { workspacePath } from "@/lib/nav";
import type { TalkingData } from "./types";
import type { TalkingState } from "./use-talking";

const short = (t: string) => (t.length > 70 ? `${t.slice(0, 68)}…` : t);

function captionLine(d: TalkingData) {
  if (!d.captions.on) return "Captions: off";
  const l = d.captions.look;
  return `Captions: ${CAPTION_LABELS.styles[l.style]}, ${CAPTION_LABELS.positions[l.position].toLowerCase()}`;
}

const cardLine = (d: TalkingData) => {
  const cta = d.endCard.cta || d.brandEndCard.cta;
  return `End card · ${cta ? `“${cta}”` : "your brand, no call to action"} · ${d.brandEndCard.holdSeconds} s`;
};
/** The measured length of the file; the estimate only when nothing was measured. */
const lengthOf = (d: TalkingData) => (d.cut?.seconds ? `${Math.round(d.cut.seconds)} s` : `about ${Math.round(d.estimate.seconds + (d.endCard.on ? d.brandEndCard.totalSeconds : 0))} s`);

export function TalkingResult({ data, state, editHref }: { data: TalkingData; state: TalkingState; editHref: string }) {
  const face = data.faces.find((f) => f.id === data.presenterId);
  return (
    <div className="grid gap-8 lg:grid-cols-[19rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-2">
        {data.cut?.url ? <video src={data.cut.url} controls playsInline className="aspect-9/16 w-76 rounded-box bg-neutral" /> : <div className="flex aspect-9/16 w-76 items-center justify-center rounded-box bg-base-200 text-sm text-secondary">The video file is missing.</div>}
        <div className="flex flex-wrap gap-2 text-sm text-secondary"><span>{lengthOf(data)} · 9:16 · {captionLine(data)}</span><Link href={editHref} className="inline-block py-1 text-base-content underline">Change captions or end card</Link></div>
        <span className="text-xs text-secondary">Changing captions or the end card only redraws them. No line is made again.</span>
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <section aria-labelledby="mk-next" className="flex flex-col gap-3 rounded-box border border-base-300 p-5">
          <h2 id="mk-next" className="text-base font-semibold">What next?</h2>
          <Button color="primary" size="lg" className="w-full" onClick={state.usePost} loading={state.pending} disabled={!data.cut}>Use in a post</Button>
          <p className="text-sm text-secondary">Opens Create post with this video attached. There you check the title, text and hashtags (we start them from your script), then pick channels and a time.</p>
          <div className="flex flex-wrap gap-2">
            <Link href={editHref} className={buttonClasses({ variant: "outline", color: "neutral" })}>Change something</Link>
            {data.cut?.url && <a href={data.cut.url} download className={buttonClasses({ variant: "outline", color: "neutral" })}>Download</a>}
            {data.contentItemId && <Link href={workspacePath(data.workspaceId, `create/plan/${data.contentItemId}`)} className={buttonClasses({ variant: "ghost", color: "neutral" })}>Fine-tune shots</Link>}
          </div>
        </section>
        <section aria-labelledby="mk-inside" className="flex flex-col gap-2 rounded-box border border-base-300 p-5">
          <h2 id="mk-inside" className="text-base font-semibold">What is in it</h2>
          <ol className="flex flex-col gap-1.5">
            {data.lines.map((l, i) => <li key={l.id} className="flex gap-2 text-sm"><span aria-hidden="true" className="text-success">✓</span><span>{i + 1} · {l.speaker === "cutaway" && l.cutawayAssetId ? "Picture" : face?.label ?? "Face"}: “{short(l.text)}”</span></li>)}
            {data.endCard.on && <li className="flex gap-2 text-sm"><span aria-hidden="true" className="text-success">✓</span><span>{cardLine(data)}</span></li>}
          </ol>
          {face && <p className="text-sm text-secondary">{face.kind === "synthetic" ? `${face.label} is made by AI.` : `${face.label} is a real person, made by AI with their signed release.`} The post is labelled as AI content.</p>}
        </section>
      </div>
    </div>
  );
}
