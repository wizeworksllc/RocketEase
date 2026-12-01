"use client";

/*
 * Make a presenter from a description: generate a portrait, then name it.
 * A portrait made here from words alone is the only thing that can be called
 * synthetic; savePresenter checks that again on the server.
 */
import { useState } from "react";
import { Button, Input, NativeSelect, Textarea } from "@wizeworks/silicaui-react";
import { generatePortrait, savePresenter } from "@/lib/actions/presenters";
import { useActionFeedback } from "@/lib/use-action-feedback";
import type { PendingPortrait, PresentersData } from "./types";

function NameIt({ data, p }: { data: PresentersData; p: PendingPortrait }) {
  const { run, pending } = useActionFeedback();
  const [label, setLabel] = useState("");
  const [voice, setVoice] = useState("");
  const save = () => {
    const [voiceModelKey, vendorVoice] = voice.split("|");
    run(() => savePresenter({ workspaceId: data.workspaceId, label, kind: "synthetic", portraitAssetId: p.assetId!, voiceModelKey: voiceModelKey || undefined, vendorVoice: vendorVoice || undefined }));
  };
  return (
    <li className="flex flex-col gap-2 rounded-box border border-base-300 p-2">
      <span className="block aspect-9/16 w-full overflow-hidden rounded-field bg-base-200">{p.url && <img src={p.url} alt="Generated portrait" className="h-full w-full object-cover" />}</span>
      <Input size="sm" aria-label="Presenter name" placeholder="Name, e.g. Maya" maxLength={80} value={label} onChange={(e) => setLabel(e.target.value)} />
      <NativeSelect size="sm" aria-label="Voice" value={voice} onChange={(e) => setVoice(e.target.value)}>
        <option value="">Voice: pick later</option>
        {data.voices.map((o) => <optgroup key={o.modelKey} label={o.label}>{o.voices.map((v) => <option key={v} value={`${o.modelKey}|${v}`}>{v}</option>)}</optgroup>)}
      </NativeSelect>
      <Button size="sm" color="primary" onClick={save} disabled={pending || !label.trim()}>Save presenter</Button>
    </li>
  );
}

function Pending({ p }: { p: PendingPortrait }) {
  if (p.state === "failed") {
    return <li className="rounded-box border border-base-300 p-3 text-xs text-error"><span aria-hidden="true">! </span>A portrait failed: {p.error ?? "the model returned nothing."}</li>;
  }
  return (
    <li className="flex aspect-9/16 flex-col items-center justify-center gap-1 rounded-box border border-dashed border-base-300 p-3 text-center text-xs text-secondary">
      <span aria-hidden="true">◌</span>Making a portrait…
    </li>
  );
}

export function PortraitMaker({ data }: { data: PresentersData }) {
  const { run, pending } = useActionFeedback();
  const [look, setLook] = useState("");
  return (
    <section className="rounded-box border border-base-300 p-5" aria-label="Make a presenter">
      <h2 className="text-base font-semibold">Make a presenter</h2>
      <p className="mt-1 text-xs text-secondary">Describe a person who does not exist. We make a portrait; you give it a name and a voice. Each portrait costs one image.</p>
      {data.canPortrait ? (
        <div className="mt-3 flex flex-col gap-2">
          <Textarea rows={2} className="w-full text-sm" maxLength={400} aria-label="Describe the presenter" value={look} onChange={(e) => setLook(e.target.value)} placeholder="A woman in her thirties with short dark hair and a grey t-shirt, in a bright home office" />
          <div><Button size="sm" onClick={() => run(() => generatePortrait({ workspaceId: data.workspaceId, look }), (r) => { if (!r.error) setLook(""); })} disabled={pending || look.trim().length < 8}>Make a portrait</Button></div>
        </div>
      ) : (
        <p className="mt-3 text-sm text-secondary">No image model is set up in this deployment, so portraits can&apos;t be made here.</p>
      )}
      {data.pending.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
          {data.pending.map((p) => (p.state === "ready" && p.assetId ? <NameIt key={p.assetId} data={data} p={p} /> : <Pending key={p.jobId} p={p} />))}
        </ul>
      )}
    </section>
  );
}
