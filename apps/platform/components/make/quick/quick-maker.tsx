"use client";

/*
 * "Make with AI" › Picture or Video: say what it shows, optionally start from
 * one of your photos (Video), pick a shape, make it. The result shows here
 * with "Use in a post"; nothing posts from this page.
 */
import { useState } from "react";
import { Button, Textarea } from "@wizeworks/silicaui-react";
import { generateImage } from "@/lib/actions/generator";
import { makeClip } from "@/lib/actions/make";
import { CLIP_SECONDS, SHAPES, type ShapeKey } from "@/lib/make/constants";
import { workspacePath } from "@/lib/nav";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { Choice } from "../choice";
import { PicturePicker } from "../talking/picture-picker";
import type { QuickData } from "./types";

const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-3 text-sm"><span className="text-secondary">{k}</span><span className="font-semibold">{v}</span></div>;

export function QuickMaker({ data }: { data: QuickData }) {
  const { run, pending, router } = useActionFeedback();
  const video = data.kind === "video";
  const [brief, setBrief] = useState(data.brandBrief);
  const [shape, setShape] = useState<ShapeKey>("9:16");
  const [photo, setPhoto] = useState<string | undefined>();
  const [seconds, setSeconds] = useState<number>(5);
  const here = (q: string) => workspacePath(data.workspaceId, `create/make?kind=${data.kind}&${q}`);
  const cost = video ? (seconds === 10 ? data.costs.clip10 : data.costs.clip5) : data.costs.picture;

  const make = () => run(async () => {
    if (video) return makeClip({ workspaceId: data.workspaceId, brief, photoAssetId: photo, seconds, aspect: shape });
    const r = await generateImage({ workspaceId: data.workspaceId, prompt: brief, aspect: SHAPES.find((s) => s.key === shape)!.image, count: 1, altText: brief.trim().slice(0, 1_000) || undefined });
    return "images" in r && r.images ? { ok: "Picture made. It's in your library too.", made: r.images.map((i) => i.assetId) } : r;
  }, (r) => {
    if ("mediaJobId" in r && r.mediaJobId) router.push(here(`job=${r.mediaJobId}`));
    if ("made" in r && Array.isArray(r.made)) router.push(here(`made=${r.made.join(",")}`));
  });

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <section aria-labelledby="q-brief" className="flex flex-col gap-3 rounded-box border border-base-300 p-5">
          <h2 id="q-brief" className="text-base font-semibold">1. {video ? "What should the clip show?" : "What should the picture show?"}</h2>
          <Textarea aria-labelledby="q-brief" rows={3} maxLength={1500} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder={video ? "A laptop on a desk, the WizeLens trace view glowing on screen, slow push-in." : "A clean desk with a laptop showing a dashboard, morning light."} />
          <p className="text-sm text-secondary">Your brand&apos;s look is added for you.</p>
        </section>
        {video && (
          <section aria-labelledby="q-photo" className="flex flex-col gap-3 rounded-box border border-base-300 p-5">
            <h2 id="q-photo" className="text-base font-semibold">2. Start from your photo? <span className="font-normal text-secondary">(optional)</span></h2>
            <PicturePicker workspaceId={data.workspaceId} n={1} library={data.library} value={photo} disabled={pending} onChange={setPhoto} />
            {photo && <button type="button" className="self-start text-sm underline" onClick={() => setPhoto(undefined)}>Don&apos;t use a photo</button>}
          </section>
        )}
        <section aria-labelledby="q-shape" className="flex flex-col gap-3 rounded-box border border-base-300 p-5">
          <h2 id="q-shape" className="text-base font-semibold">{video ? "3" : "2"}. Shape{video ? " and length" : ""}</h2>
          <div className="flex flex-wrap gap-5">
            <Choice label="Shape" value={shape} options={SHAPES.map((s) => ({ value: s.key, label: `${s.label} · ${s.hint}` }))} onChange={(v) => setShape(v as ShapeKey)} />
            {video && <Choice label="Length" value={String(seconds)} options={CLIP_SECONDS.map((s) => ({ value: String(s), label: `${s} s` }))} onChange={(v) => setSeconds(Number(v))} />}
          </div>
        </section>
      </div>
      <aside aria-label="Make it" className="flex flex-col gap-3 self-start rounded-box border border-base-300 p-5">
        <h2 className="text-base font-semibold">Ready to make</h2>
        <Row k="Shape" v={shape} />
        {video && <Row k="Length" v={`${seconds} s`} />}
        <Row k="Cost" v={cost ?? "not priced yet"} />
        <Button color="primary" size="lg" className="w-full" onClick={make} loading={pending} disabled={brief.trim().length < 3}>{video ? "Make clip" : "Make picture"}</Button>
        <p className="text-sm text-secondary">{video ? "A clip takes a few minutes. You can leave this page." : "A picture takes under a minute."} It lands in your library marked as made by AI.</p>
      </aside>
    </div>
  );
}
