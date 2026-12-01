"use client";

/*
 * "Get the release form", inside Add a face. Name, end date and use are the
 * dialog's own fields, so the signed form matches the record exactly.
 */
import { useEffect, useState } from "react";
import { Button, Input } from "@wizeworks/silicaui-react";
import { emailReleaseForm, releaseDefaults, releaseFormPdf } from "@/lib/actions/release-form";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { Choice } from "../choice";

export type FaceFields = { person: string; until: string; scope: "both" | "organic" };

type Props = { workspaceId: string; fields: FaceFields; onFields: (f: Partial<FaceFields>) => void; onBack: () => void };

function save(base64: string, fileName: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: fileName });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Field({ id, label, hint, ...input }: { id: string; label: string; hint?: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <Input id={id} {...input} />
      {hint && <span className="text-sm text-secondary">{hint}</span>}
    </div>
  );
}

export function ReleaseFormView({ workspaceId, fields, onFields, onBack }: Props) {
  const { run, notify, pending } = useActionFeedback();
  const [who, setWho] = useState({ business: "", contact: "", to: "", fromKit: true });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    releaseDefaults({ workspaceId }).then((d) => { if ("business" in d) setWho((w) => ({ ...w, business: w.business || d.business, contact: w.contact || d.contact, fromKit: d.fromKit })); });
  }, [workspaceId]);
  const release = { workspaceId, business: who.business, person: fields.person, contact: who.contact, scope: fields.scope, endsOn: fields.until };
  const ready = who.business.trim() && who.contact.trim() && fields.person.trim() && fields.until;

  async function download() {
    setBusy(true);
    const r = await releaseFormPdf(release).catch(() => ({ error: "The PDF could not be made. Try again." }));
    setBusy(false);
    if ("error" in r) notify({ error: r.error });
    else save(r.base64, r.fileName);
  }

  return (
    <div className="mt-4 flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="rel-business" label="Your business" hint={who.fromKit ? "Your legal name, from Brand › Identity." : "Your workspace name. Add a legal name in Brand › Identity."} maxLength={120} value={who.business} onChange={(e) => setWho({ ...who, business: e.target.value })} />
        <Field id="rel-contact" label="They write to" hint="To ask a question or to stop." type="email" value={who.contact} onChange={(e) => setWho({ ...who, contact: e.target.value })} />
        <Field id="rel-person" label="Their full name" maxLength={120} value={fields.person} onChange={(e) => onFields({ person: e.target.value })} />
        <Field id="rel-to" label="Their email" hint="Only to email the form." type="email" value={who.to} onChange={(e) => setWho({ ...who, to: e.target.value })} />
        <Field id="rel-until" label="Release ends" type="date" value={fields.until} onChange={(e) => onFields({ until: e.target.value })} />
        <Choice label="They agree to" value={fields.scope} options={[{ value: "both", label: "Posts and ads" }, { value: "organic", label: "Posts only" }]} onChange={(v) => onFields({ scope: v as FaceFields["scope"] })} />
      </div>
      <p className="text-sm text-secondary">When the release ends, videos already posted stay up. RocketEase makes and posts no new ones.</p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" color="neutral" onClick={onBack}>← Back to add a face</Button>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" color="neutral" loading={busy} disabled={!ready} onClick={download}>Download PDF</Button>
          <Button color="primary" loading={pending} disabled={!ready || !who.to.trim()} onClick={() => run(() => emailReleaseForm({ ...release, to: who.to }))}>Email it to them</Button>
        </div>
      </div>
    </div>
  );
}
