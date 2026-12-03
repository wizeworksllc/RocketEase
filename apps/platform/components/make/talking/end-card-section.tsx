"use client";

/*
 * Step 5: the end card. The brand's card, on by default; this video can
 * switch it off or say its own line. The preview is drawn by the same code
 * that draws the video's card.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Input, Switch } from "@wizeworks/silicaui-react";
import { previewEndCard } from "@/lib/actions/end-card";
import { END_CARD_LIMITS } from "@/lib/media/end-card/settings";
import { workspacePath } from "@/lib/nav";
import type { TalkingData } from "./types";
import type { TalkingState } from "./use-talking";

/** Redrawn a moment after typing stops, never on every key. */
export function useCardPreview(workspaceId: string, cta: string | null, key: string) {
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      const r = await previewEndCard({ workspaceId, placement: "meta_reels_9x16", cta });
      if (live && "uri" in r) setUri(r.uri);
    }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [workspaceId, cta, key]);
  return uri;
}

export function EndCardSection({ data, state }: { data: TalkingData; state: TalkingState }) {
  const { endCard, setEndCard, rendering } = state;
  const uri = useCardPreview(data.workspaceId, endCard.cta, "talking");
  const brandHref = workspacePath(data.workspaceId, "brand/end-card");
  return (
    <section aria-labelledby="mk-end" className="flex flex-col gap-4 rounded-box border border-base-300 p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 id="mk-end" className="text-base font-semibold">5. End card</h2>
        <label className="flex items-center gap-2 text-sm font-semibold">{endCard.on ? "On" : "Off"}<Switch checked={endCard.on} disabled={rendering} onCheckedChange={(on: boolean) => setEndCard({ ...endCard, on })} aria-label="End card" /></label>
      </div>
      {endCard.on ? (
        <div className="flex flex-wrap items-start gap-5">
          <div className="aspect-9/16 w-34 shrink-0 overflow-hidden rounded-box bg-neutral">
            {uri && <img src={uri} alt="This video's end card" className="h-full w-full object-cover" />}
          </div>
          <div className="flex min-w-0 flex-1 basis-64 flex-col gap-3">
            <p className="text-sm text-secondary">Your brand&apos;s end card. It shows for {data.brandEndCard.holdSeconds} s after the last line, and the last shot fades into it.</p>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              Call to action for this video
              <Input value={endCard.cta ?? ""} placeholder={data.brandEndCard.cta || "None yet. For example: Visit us today"} maxLength={END_CARD_LIMITS.cta} disabled={rendering} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEndCard({ ...endCard, cta: e.target.value || null })} />
            </label>
            <span className="text-sm text-secondary">{data.brandEndCard.cta ? "Empty: the brand’s line." : "Empty: no call to action on the card."} Changing it here changes this video only. <Link href={brandHref} className="text-base-content underline">Edit the brand&apos;s end card</Link></span>
            <span className="text-sm text-secondary">Captions stop before the card. Changing the card only redraws the end. No line is made again.</span>
          </div>
        </div>
      ) : (
        <p className="text-sm text-secondary">The video ends on the last frame of the last line.</p>
      )}
    </section>
  );
}
