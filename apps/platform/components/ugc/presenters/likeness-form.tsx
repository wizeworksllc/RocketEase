"use client";

/*
 * Add a real person. Owner-only, and the whole consent record is required:
 * who they are, the signed evidence, until when, and where their face may be
 * used. The server refuses anything incomplete; this form only collects it.
 */
import { useState } from "react";
import { Button, Input, NativeSelect } from "@wizeworks/silicaui-react";
import { savePresenter } from "@/lib/actions/presenters";
import { useActionFeedback } from "@/lib/use-action-feedback";
import type { PresentersData } from "./types";

const Label = ({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) => <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-secondary">{children}</label>;
const EMPTY = { label: "", portrait: "", person: "", evidence: "", expires: "", scope: "organic" as "organic" | "paid" | "both" };

function Pick({ id, data, value, onChange, none }: { id: string; data: PresentersData; value: string; onChange: (v: string) => void; none: string }) {
  return (
    <NativeSelect id={id} size="sm" className="w-full" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{none}</option>
      {data.library.map((a) => <option key={a.id} value={a.id}>{a.fileName}</option>)}
    </NativeSelect>
  );
}

export function LikenessForm({ data }: { data: PresentersData }) {
  const { run, pending } = useActionFeedback();
  const [f, setF] = useState(EMPTY);
  const set = (k: keyof typeof EMPTY) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  if (!data.isOwner) {
    return <p className="text-sm text-secondary">Only an organization owner can add a real person, because it records that they consented.</p>;
  }
  const save = () =>
    run(
      () => savePresenter({ workspaceId: data.workspaceId, label: f.label, kind: "likeness", portraitAssetId: f.portrait, consentPersonName: f.person, consentEvidenceAssetId: f.evidence || undefined, expiresAt: f.expires || undefined, scope: f.scope }),
      (r) => { if (!r.error) setF(EMPTY); },
    );

  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div><Label htmlFor="lk-label">Presenter name</Label><Input id="lk-label" size="sm" className="w-full" maxLength={80} value={f.label} onChange={(e) => set("label")(e.target.value)} /></div>
      <div><Label htmlFor="lk-person">Full name of the person</Label><Input id="lk-person" size="sm" className="w-full" maxLength={200} value={f.person} onChange={(e) => set("person")(e.target.value)} /></div>
      <div><Label htmlFor="lk-portrait">Photo of their face</Label><Pick id="lk-portrait" data={data} value={f.portrait} onChange={set("portrait")} none="Pick a photo from the library" /></div>
      <div><Label htmlFor="lk-evidence">Signed consent</Label><Pick id="lk-evidence" data={data} value={f.evidence} onChange={set("evidence")} none="Pick the signed release from the library" /></div>
      <div><Label htmlFor="lk-expires">Consent ends</Label><Input id="lk-expires" type="date" size="sm" className="w-full" value={f.expires} onChange={(e) => set("expires")(e.target.value)} /></div>
      <div>
        <Label htmlFor="lk-scope">They agreed to</Label>
        <NativeSelect id="lk-scope" size="sm" className="w-full" value={f.scope} onChange={(e) => set("scope")(e.target.value)}>
          <option value="organic">Organic posts only</option>
          <option value="paid">Paid ads only</option>
          <option value="both">Organic posts and paid ads</option>
        </NativeSelect>
      </div>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2">
        <Button size="sm" color="primary" onClick={save} disabled={pending || !f.label.trim() || !f.portrait}>Add real person</Button>
        <span className="text-xs text-secondary">Upload the photo and the signed release in Content first. This is recorded in the audit log.</span>
      </div>
    </div>
  );
}
