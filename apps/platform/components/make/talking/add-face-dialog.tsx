"use client";

/*
 * Add a real person, in place: their photo and the signed release are
 * dropped right here. Owner-only, and the whole consent record is required;
 * the server refuses anything incomplete, this only collects it.
 */
import { useState } from "react";
import Link from "next/link";
import { Button, Checkbox, Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, Input } from "@wizeworks/silicaui-react";
import { savePresenter } from "@/lib/actions/presenters";
import { workspacePath } from "@/lib/nav";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { Choice } from "../choice";
import { UploadSlot } from "../upload-slot";
import { ReleaseFormView } from "./release-form-view";

const EMPTY = { photo: null as string | null, release: null as string | null, person: "", until: "", scope: "both" as "both" | "organic", agreed: false };
type View = "face" | "release";

function Form({ workspaceId, close, view, setView }: { workspaceId: string; close: () => void; view: View; setView: (v: View) => void }) {
  const { run, pending } = useActionFeedback();
  const [f, setF] = useState(EMPTY);
  const ready = f.photo && f.release && f.person.trim() && f.until && f.agreed;
  const save = () => run(
    () => savePresenter({ workspaceId, label: f.person.trim().split(/\s+/)[0], kind: "likeness", portraitAssetId: f.photo!, consentPersonName: f.person.trim(), consentEvidenceAssetId: f.release!, expiresAt: f.until, scope: f.scope }),
    (r) => { if (!r.error) { setF(EMPTY); close(); } },
  );
  return (
    <>
      {view === "release" && <ReleaseFormView workspaceId={workspaceId} fields={f} onFields={(p) => setF((x) => ({ ...x, ...p }))} onBack={() => setView("face")} />}
      {/* Hidden, not unmounted: an uploaded photo keeps its preview while the form view is open. */}
      <div hidden={view !== "face"} className="mt-4 flex flex-col gap-4">
        <UploadSlot workspaceId={workspaceId} id="face-photo" label="Their photo" hint="Face the camera, good light, shoulders up." accept="image/*" onDone={(id) => setF((x) => ({ ...x, photo: id }))} />
        <div className="flex flex-col gap-2">
          <UploadSlot workspaceId={workspaceId} id="face-release" label="Signed release" hint="PDF or a photo of the signed paper." accept="application/pdf,image/*" onDone={(id) => setF((x) => ({ ...x, release: id }))} />
          <p className="text-sm">No release yet? <button type="button" className="font-semibold underline" onClick={() => setView("release")}>Get the release form</button></p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5"><label htmlFor="face-name" className="text-sm font-semibold">Their full name</label><Input id="face-name" maxLength={200} placeholder="As written on the release" value={f.person} onChange={(e) => setF({ ...f, person: e.target.value })} /></div>
          <div className="flex flex-col gap-1.5"><label htmlFor="face-until" className="text-sm font-semibold">Release ends</label><Input id="face-until" type="date" value={f.until} onChange={(e) => setF({ ...f, until: e.target.value })} /></div>
        </div>
        <Choice label="They agreed to" value={f.scope} options={[{ value: "both", label: "Posts and ads" }, { value: "organic", label: "Posts only" }]} onChange={(v) => setF({ ...f, scope: v as "both" | "organic" })} />
        <label className="flex items-start gap-2 text-sm">
          <Checkbox checked={f.agreed} onChange={(e) => setF({ ...f, agreed: e.target.checked })} />
          <span>This person signed the release above and agrees to have their face and voice made by AI.</span>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm text-secondary">Only workspace owners add real people. We keep a record.</span>
          <div className="flex gap-2">
            <DialogClose><Button variant="ghost" color="neutral">Cancel</Button></DialogClose>
            <Button color="primary" onClick={save} loading={pending} disabled={!ready}>Add face</Button>
          </div>
        </div>
      </div>
    </>
  );
}

type Props = { workspaceId: string; isOwner: boolean; disabled: boolean; compact?: boolean };

const COPY: Record<View, string> = {
  face: "A real person, with their signed release.",
  release: "A PDF they can sign on screen or on paper. When it comes back signed, upload it under “Signed release”.",
};

export function AddFaceDialog({ workspaceId, isOwner, disabled, compact }: Props) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("face");
  const show = (o: boolean) => { setOpen(o); if (!o) setView("face"); };
  return (
    <Dialog open={open} onOpenChange={show}>
      {compact ? (
        <Button size="sm" variant="outline" color="neutral" disabled={disabled} onClick={() => show(true)}>Add a real person</Button>
      ) : (
        <button type="button" disabled={disabled} onClick={() => show(true)} className="flex w-28 flex-col items-center justify-center gap-1 rounded-box border border-dashed border-base-300 p-2 text-sm font-semibold hover:border-base-content/40 disabled:opacity-60">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          Add a face
        </button>
      )}
      <DialogContent className="max-w-150">
        <DialogTitle>{view === "face" ? "Add a face" : "Get the release form"}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-secondary">
          {COPY[view]}{view === "face" && <> Or <Link className="underline" href={workspacePath(workspaceId, "create/make/faces")}>describe a new face</Link> for AI to make.</>}
        </DialogDescription>
        {isOwner ? <Form workspaceId={workspaceId} close={() => show(false)} view={view} setView={setView} /> : <p className="mt-4 text-sm">Only a workspace owner can add a real person, because it records that they agreed. Ask an owner, or use a ready-made face.</p>}
      </DialogContent>
    </Dialog>
  );
}
