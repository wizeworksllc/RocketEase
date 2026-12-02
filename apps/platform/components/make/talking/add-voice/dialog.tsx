"use client";

/*
 * "Add a voice": copy a real person's voice from a short recording, with
 * their signed release. Three steps in one window — who and the release,
 * the recording, then the voice itself. Owner-only, like adding a real face.
 */
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button, Checkbox, Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@wizeworks/silicaui-react";
import { MissingValue } from "@/components/shared/hint";
import { startVoiceCopy } from "@/lib/actions/voice-copy";
import type { VoiceCopyView } from "@/lib/media/voice/copy-view";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { UploadSlot } from "../../upload-slot";
import { ReleaseFormView } from "../release-form-view";
import type { TalkingData } from "../types";
import { Made } from "./made";
import { Recorder } from "./recorder";
import { NEW, Who, consentReady, nameOf, type WhoFields } from "./who";

type View = "who" | "release" | "record" | "made";
type Pair = { modelKey: string; vendorVoice: string };
const TITLE: Record<View, string> = { who: "Add a voice", release: "Get the release form", record: "Record their voice", made: "Their voice" };
const NOTE: Partial<Record<View, string>> = { who: "A real person's voice, copied from a short recording. Only with their signed release.", record: "A quiet room, their normal speaking voice, about 30 seconds." };

const Plus = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>;

function Footer({ credits, children }: { credits: number | null; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-base-300 pt-4">
      <span className="text-sm text-secondary">Making the voice: {credits === null ? <MissingValue reason="No credit rate is set for voice copies yet, so nothing is charged." /> : `${credits} credits, one time.`}</span>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function MadeStep({ workspaceId, voiceId, onAgain, onUse }: { workspaceId: string; voiceId: string; onAgain: () => void; onUse: (p: Pair) => void }) {
  const [made, setMade] = useState<VoiceCopyView | null>(null);
  return (
    <div className="mt-4 flex flex-col gap-4">
      <Made workspaceId={workspaceId} voiceId={voiceId} onView={setMade} />
      <div className="flex flex-wrap justify-between gap-2 border-t border-base-300 pt-4">
        <Button variant="ghost" color="neutral" onClick={onAgain}>Record again</Button>
        <Button color="primary" disabled={!made?.pair} onClick={() => made?.pair && onUse(made.pair)}>Use this voice</Button>
      </div>
    </div>
  );
}

type WhoStepProps = { data: TalkingData; people: TalkingData["faces"]; f: WhoFields; set: (p: Partial<WhoFields>) => void; make: ReactNode; setView: (v: View) => void; setSample: (id: string | null) => void; agreed: boolean; setAgreed: (b: boolean) => void };

function WhoStep({ data, people, f, set, make, setView, setSample, agreed, setAgreed }: WhoStepProps) {
  const [upload, setUpload] = useState(false);
  return (
    <div className="mt-4 flex flex-col gap-4">
      <Who workspaceId={data.workspaceId} people={people} f={f} set={set} onReleaseForm={() => setView("release")} />
      {upload && <UploadSlot workspaceId={data.workspaceId} id="voice-sample" label="Their recording" hint="A clip of only them talking. At least 10 seconds." accept="audio/*" onDone={setSample} />}
      <label className="flex items-start gap-2 text-sm">
        <Checkbox checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>This is their voice, and they agreed to have it copied by AI under the release above.</span>
      </label>
      <Footer credits={data.voiceCopyCredits}>
        <DialogClose><Button variant="ghost" color="neutral">Cancel</Button></DialogClose>
        {upload ? make : <><Button variant="outline" color="neutral" onClick={() => setUpload(true)}>Upload a recording</Button><Button color="primary" disabled={!consentReady(f) || !agreed} onClick={() => setView("record")}>Next: record</Button></>}
      </Footer>
      <p className="text-sm text-secondary">Only workspace owners copy a real person&apos;s voice. We keep a record.</p>
    </div>
  );
}

function Steps({ data, onUse, view, setView }: { data: TalkingData; onUse: (p: Pair) => void; view: View; setView: (v: View) => void }) {
  const people = data.faces.filter((f) => f.kind === "likeness" && f.usable);
  const [f, setF] = useState<WhoFields>({ who: people[0]?.id ?? NEW, person: "", release: null, until: "", scope: "both" });
  const [agreed, setAgreed] = useState(false);
  const [sample, setSample] = useState<string | null>(null);
  const [voiceId, setVoiceId] = useState<string | null>(null);
  const { run, pending } = useActionFeedback();
  const set = (p: Partial<WhoFields>) => setF((x) => ({ ...x, ...p }));
  const start = () => run(
    () => startVoiceCopy({ workspaceId: data.workspaceId, sampleAssetId: sample!, presenterId: f.who === NEW ? undefined : f.who, person: f.person, releaseAssetId: f.release ?? "", until: f.until, scope: f.scope, agreed: true }),
    (r) => { if (r.voiceId) { setVoiceId(r.voiceId); setView("made"); } },
  );
  const make = <Button color="primary" onClick={start} loading={pending} disabled={!consentReady(f) || !agreed || !sample}>Make the voice</Button>;

  if (view === "made" && voiceId) return <MadeStep workspaceId={data.workspaceId} voiceId={voiceId} onUse={onUse} onAgain={() => { setSample(null); setVoiceId(null); setView("record"); }} />;
  return (
    <>
      {view === "release" && <ReleaseFormView workspaceId={data.workspaceId} fields={f} onFields={set} onBack={() => setView("who")} />}
      {view === "record" && (
        <div className="mt-4 flex flex-col gap-4">
          <Recorder workspaceId={data.workspaceId} name={nameOf(f, people)} onSample={setSample} />
          <Footer credits={data.voiceCopyCredits}><Button variant="ghost" color="neutral" onClick={() => setView("who")}>Back</Button>{make}</Footer>
        </div>
      )}
      {/* Hidden, not unmounted: an uploaded release keeps its preview while the form view is open. */}
      <div hidden={view !== "who"}><WhoStep data={data} people={people} f={f} set={set} make={make} setView={setView} setSample={setSample} agreed={agreed} setAgreed={setAgreed} /></div>
    </>
  );
}

type Props = { data: TalkingData; disabled: boolean; onUse: (p: Pair) => void };

export function AddVoiceDialog({ data, disabled, onUse }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("who");
  const show = (o: boolean) => { setOpen(o); if (!o) { setView("who"); router.refresh(); } };
  return (
    <Dialog open={open} onOpenChange={show}>
      <button type="button" disabled={disabled} onClick={() => show(true)} className="inline-flex h-11 items-center gap-1.5 rounded-full border border-dashed border-base-content/40 px-3.5 text-sm font-semibold hover:border-base-content disabled:opacity-60"><Plus />Add a voice</button>
      <DialogContent className="max-w-150">
        <DialogTitle>{TITLE[view]}</DialogTitle>
        {NOTE[view] && <DialogDescription className="mt-1 text-sm text-secondary">{NOTE[view]}</DialogDescription>}
        {data.isOwner
          ? <Steps data={data} onUse={(p) => { onUse(p); show(false); }} view={view} setView={setView} />
          : <p className="mt-4 text-sm">Only a workspace owner can copy a real person&apos;s voice, because it records that they agreed. Ask an owner, or pick a ready-made voice.</p>}
      </DialogContent>
    </Dialog>
  );
}
