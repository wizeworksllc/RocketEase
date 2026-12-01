"use client";

/*
 * The card as the video will draw it, per app. Drawn on the server by the
 * video's own renderer, a moment after the last change.
 */
import { useEffect, useState } from "react";
import { previewEndCard } from "@/lib/actions/end-card";
import type { EndCardSettings } from "@/lib/media/end-card/settings";
import type { Placement } from "@/lib/media/canvas/specs";

export type AppTab = { placement: Placement; label: string; handle: string | null };

export function useEndCardPreview(workspaceId: string, placement: Placement, card: EndCardSettings) {
  const [drawn, setDrawn] = useState<{ uri: string; logo: string } | null>(null);
  const key = JSON.stringify(card);
  useEffect(() => {
    let live = true;
    const t = setTimeout(async () => {
      const r = await previewEndCard({ workspaceId, placement, card: JSON.parse(key) as EndCardSettings });
      if (live && "uri" in r) setDrawn(r);
    }, 400);
    return () => { live = false; clearTimeout(t); };
  }, [workspaceId, placement, key]);
  return drawn;
}

export function EndCardPreview({ apps, placement, onPlacement, uri, lastFrame }: { apps: AppTab[]; placement: Placement; onPlacement: (p: Placement) => void; uri: string | null; lastFrame: boolean }) {
  return (
    <aside aria-label="Preview" className="flex shrink-0 flex-col items-center gap-3">
      <div role="tablist" aria-label="Preview for" className="flex gap-1 rounded-field border border-base-300 p-1">
        {apps.map((a) => (
          <button key={a.placement} type="button" role="tab" aria-selected={a.placement === placement} onClick={() => onPlacement(a.placement)} className={`min-h-9 rounded-field px-3 text-sm ${a.placement === placement ? "bg-neutral font-semibold text-neutral-content" : "hover:bg-base-200"}`}>{a.label}</button>
        ))}
      </div>
      <div className={`aspect-9/16 w-72 overflow-hidden rounded-box ${lastFrame ? "bg-base-300" : "bg-neutral"}`}>
        {uri && <img src={uri} alt="The end card for this app" className="h-full w-full object-cover" />}
      </div>
      <p className="max-w-72 text-center text-sm text-secondary">Drawn the way the video draws it, inside the area clear of the app&apos;s buttons.{lastFrame ? " Grey stands in for your video's last frame." : ""}</p>
    </aside>
  );
}
