"use client";

/*
 * Step 3: the copy is being made, failed, or ready. Ready plays the first line
 * (made at once, which also keeps the vendor from deleting the copy) and lets
 * the owner try a line of their own before using the voice.
 */
import { useEffect, useState } from "react";
import { Button, Textarea } from "@wizeworks/silicaui-react";
import { readLine, readVoiceCopy, sayWithVoice } from "@/lib/actions/voice-copy";
import type { LineView, VoiceCopyView } from "@/lib/media/voice/copy-view";
import { useActionFeedback } from "@/lib/use-action-feedback";

const POLL_MS = 4000;
const DAY = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric" });

/** Re-reads `read` until `done` says stop. */
function usePolled<T>(read: () => Promise<T>, done: (v: T) => boolean, key: string | null): T | null {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    if (!key) return;
    let live = true;
    const tick = async () => { const v = await read().catch(() => null); if (!live || v === null) return; setValue(v); if (!done(v)) setTimeout(tick, POLL_MS); };
    void tick();
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return value;
}

function Line({ line, label }: { line: LineView | null; label: string }) {
  if (!line) return null;
  if (line.state === "working") return <p className="flex items-center gap-2 text-sm"><span className="loading loading-sm" aria-hidden="true" />{label}: making it…</p>;
  if (line.state === "failed") return <p className="text-sm text-error" role="alert">{label}: {line.reason}</p>;
  return <div className="flex flex-col gap-1"><span className="text-sm font-semibold">{label}</span>{line.url && <audio src={line.url} controls className="w-full" />}</div>;
}

function TryLine({ workspaceId, voiceId }: { workspaceId: string; voiceId: string }) {
  const { run, pending } = useActionFeedback();
  const [text, setText] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const line = usePolled(() => readLine({ workspaceId, mediaJobId: jobId! }), (v) => v?.state !== "working", jobId);
  const say = () => run(() => sayWithVoice({ workspaceId, voiceId, text }), (r) => { if (r.mediaJobId) setJobId(r.mediaJobId); });
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="voice-try" className="text-sm font-semibold">Try your own line</label>
      <Textarea id="voice-try" rows={2} maxLength={300} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a line for them to say" />
      <Button size="sm" variant="outline" color="neutral" className="self-start" loading={pending} disabled={!text.trim()} onClick={say}>Say it</Button>
      {jobId && <Line line={line} label="Your line" />}
    </div>
  );
}

const SCOPE = { both: "Posts and ads", organic: "Posts only", paid: "Ads only" } as const;

function Ready({ v, workspaceId, voiceId }: { v: VoiceCopyView; workspaceId: string; voiceId: string }) {
  return (
    <div className="flex flex-col gap-4">
      <span className="badge self-start gap-1.5"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>Voice ready</span>
      <p className="text-sm text-secondary">Listen to it. If it does not sound like them, record again.</p>
      <Line line={v.test} label="Test line" />
      <TryLine workspaceId={workspaceId} voiceId={voiceId} />
      <dl className="grid grid-cols-[8rem_minmax(0,1fr)] gap-x-3 gap-y-2 border-t border-base-300 pt-4 text-sm">
        {v.linkedToFace && <><dt className="text-secondary">Linked to</dt><dd>{v.label}&apos;s face. Picking that face picks this voice.</dd></>}
        <dt className="text-secondary">Use in</dt><dd>{SCOPE[v.scope]}</dd>
        {v.expiresAt && <><dt className="text-secondary">Release ends</dt><dd>{DAY.format(new Date(v.expiresAt))}. After that, no new videos with it.</dd></>}
      </dl>
    </div>
  );
}

type Props = { workspaceId: string; voiceId: string; onView: (v: VoiceCopyView) => void };

export function Made({ workspaceId, voiceId, onView }: Props) {
  const v = usePolled(() => readVoiceCopy({ workspaceId, voiceId }), (x) => !x || x.state === "failed" || (x.state === "ready" && x.test?.state !== "working" && x.test !== null), voiceId);
  useEffect(() => { if (v) onView(v); }, [v]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!v || v.state === "making") {
    return <p className="flex items-center gap-3 py-6 text-sm"><span className="loading loading-md" aria-hidden="true" />Making the voice. This can take a few minutes. You can close this window: the voice shows in the list when it is ready.</p>;
  }
  if (v.state === "failed") return <p className="text-sm text-error" role="alert">The voice could not be made: {v.reason}</p>;
  return <Ready v={v} workspaceId={workspaceId} voiceId={voiceId} />;
}
