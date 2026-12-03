"use client";

/*
 * Brand › End card. What it says, how it looks, and a preview per app drawn
 * by the video's own renderer. Saving changes the next video made, and the
 * next time any video with a card is made again.
 */
import Link from "next/link";
import { useState } from "react";
import { Button, Input, NativeSelect, Switch } from "@wizeworks/silicaui-react";
import { Choice } from "@/components/make/choice";
import { saveEndCard } from "@/lib/actions/end-card";
import { brandPath } from "@/lib/brand/sections";
import type { Placement } from "@/lib/media/canvas/specs";
import { BACKGROUND_LABELS, END_CARD_BACKGROUNDS, END_CARD_HOLDS, END_CARD_LIMITS, type EndCardSettings } from "@/lib/media/end-card/settings";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { EndCardPreview, useEndCardPreview, type AppTab } from "./preview";

export type EndCardPageData = {
  workspaceId: string;
  canEdit: boolean;
  settings: EndCardSettings;
  links: string[];
  apps: AppTab[];
  logos: { role: string; label: string; inKit: boolean }[];
};

const Box = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="flex flex-col gap-4 rounded-box border border-base-300 p-5"><h3 className="text-base font-semibold">{title}</h3>{children}</section>
);

function Says({ data, v, set }: { data: EndCardPageData; v: EndCardSettings; set: (p: Partial<EndCardSettings>) => void }) {
  const links = v.link && !data.links.includes(v.link) ? [v.link, ...data.links] : data.links;
  return (
    <Box title="What it says">
      <label className="flex flex-col gap-1.5 text-sm font-medium">Call to action
        <Input value={v.cta} maxLength={END_CARD_LIMITS.cta} placeholder="Try it free" disabled={!data.canEdit} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set({ cta: e.target.value })} />
        <span className="font-normal text-secondary">Short and plain. {v.cta.length} of {END_CARD_LIMITS.cta} characters. Empty: no call to action.</span>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">Link to show
        <NativeSelect value={v.link} disabled={!data.canEdit} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set({ link: e.target.value })}>
          {links.map((l) => <option key={l} value={l}>{l}</option>)}
          <option value="">No link</option>
        </NativeSelect>
        <span className="font-normal text-secondary">From the links in <Link href={brandPath(data.workspaceId, "identity")} className="text-base-content underline">Identity</Link>. Shown as text: people cannot tap a link inside a video.</span>
      </label>
      <div className="flex flex-col gap-2">
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" className="size-4 accent-neutral" checked={v.follow} disabled={!data.canEdit} onChange={(e) => set({ follow: e.target.checked })} />Ask people to follow</label>
        <ul className="divide-y divide-base-200 rounded-field border border-base-300 text-sm">
          {data.apps.map((a) => <li key={a.placement} className="flex items-center justify-between gap-3 px-3 py-1.5"><span>{a.label}</span>{a.handle ? <span className="font-medium">Follow {a.handle} for more</span> : <span className="text-secondary">No handle yet. <Link href={brandPath(data.workspaceId, "channels")} className="inline-block py-1 text-base-content underline">Add it</Link></span>}</li>)}
        </ul>
        <span className="text-sm text-secondary">Handles come from Channel presence. An app with no handle shows no follow line.</span>
      </div>
    </Box>
  );
}

function Looks({ data, v, set, used }: { data: EndCardPageData; v: EndCardSettings; set: (p: Partial<EndCardSettings>) => void; used: string | null }) {
  return (
    <Box title="How it looks">
      <Choice label="Background" value={v.background} disabled={!data.canEdit} options={END_CARD_BACKGROUNDS.map((b) => ({ value: b, label: BACKGROUND_LABELS[b] }))} onChange={(b) => set({ background: b as EndCardSettings["background"] })} />
      <div className="flex flex-col gap-2">
        <span className="text-sm text-secondary">Logo: the first one your kit has that can be seen on this background, from <Link href={brandPath(data.workspaceId, "visual")} className="text-base-content underline">Visual identity</Link></span>
        <ol className="divide-y divide-base-200 rounded-field border border-base-300 text-sm">
          {data.logos.map((l, i) => <li key={l.role} className="flex justify-between gap-3 px-3 py-2.5"><span className={used === l.role ? "font-semibold" : ""}>{i + 1} · {l.label}</span><span className={used === l.role ? "font-semibold" : "text-secondary"}>{used === l.role ? "✓ Used" : l.inKit ? "In your kit" : "Not added"}</span></li>)}
        </ol>
        <span className="text-sm text-secondary">A logo too dark for a dark card is skipped, and so is one too light for a white card. It always keeps clear space and a minimum size.</span>
      </div>
      <Choice label="How long it stays" value={String(v.holdMs)} disabled={!data.canEdit} options={END_CARD_HOLDS.map((h) => ({ value: String(h), label: `${h / 1000} s` }))} onChange={(h) => set({ holdMs: Number(h) as EndCardSettings["holdMs"] })} />
    </Box>
  );
}

export function EndCardEditor({ data }: { data: EndCardPageData }) {
  const [v, setV] = useState(data.settings);
  const [placement, setPlacement] = useState<Placement>(data.apps[0].placement);
  const set = (p: Partial<EndCardSettings>) => setV((cur) => ({ ...cur, ...p }));
  const drawn = useEndCardPreview(data.workspaceId, placement, v);
  const { run, pending } = useActionFeedback();
  return (
    <div className="mt-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-start gap-8">
        <div className="flex min-w-0 flex-1 basis-96 flex-col gap-4">
          <section className="flex items-center justify-between gap-4 rounded-box border border-base-300 p-5">
            <div><div className="font-semibold">Add it to every new video</div><div className="mt-1 text-sm text-secondary">One video can still switch it off or change the line.</div></div>
            <label className="flex items-center gap-2 text-sm font-semibold">{v.on ? "On" : "Off"}<Switch checked={v.on} disabled={!data.canEdit} onCheckedChange={(on: boolean) => set({ on })} aria-label="Add the end card to every new video" /></label>
          </section>
          <Says data={data} v={v} set={set} />
          <Looks data={data} v={v} set={set} used={drawn?.logo ?? null} />
          {data.canEdit ? <Button color="primary" size="lg" className="self-start" loading={pending} onClick={() => run(() => saveEndCard({ workspaceId: data.workspaceId, card: v }))}>Save end card</Button> : <p className="text-sm text-secondary">Only people who can change workspace settings can change the end card.</p>}
        </div>
        <EndCardPreview apps={data.apps} placement={placement} onPlacement={setPlacement} uri={drawn?.uri ?? null} lastFrame={v.background === "last_frame"} />
      </div>
    </div>
  );
}
