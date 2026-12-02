"use client";

/*
 * Step 2: they read a short script out loud, here. The bar shows when the
 * recording is long enough; the finished take goes to the library like any
 * upload, and its id is handed back.
 */
import { useEffect } from "react";
import { Button } from "@wizeworks/silicaui-react";
import { useUploads } from "@/components/library/use-uploads";
import { MAX_SECONDS, useRecorder } from "./use-recorder";

export const MIN_SECONDS = 10;

const script = (name: string) =>
  `Hi, I'm ${name}. Thanks for stopping by. I want to show you something we have been working on for a long time. It is simple, it is fast, and I think you will like it. Let me tell you how it works, and why our customers keep coming back for more.`;

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Meter({ seconds }: { seconds: number }) {
  const pct = Math.min(100, Math.round((seconds / 30) * 100));
  return (
    <div className="flex flex-col gap-1.5">
      <div role="progressbar" aria-label="Length of the recording" aria-valuemin={0} aria-valuemax={30} aria-valuenow={Math.min(seconds, 30)} className="relative h-1.5 rounded-full bg-base-300">
        <span className="absolute inset-y-0 left-0 rounded-full bg-base-content" style={{ width: `${pct}%` }} />
        <span aria-hidden="true" className="absolute -top-1 left-1/3 h-3.5 w-0.5 bg-base-content" />
      </div>
      <div className="flex justify-between text-xs text-secondary"><span>0:00</span><span>{MIN_SECONDS} s needed</span><span>0:30</span></div>
    </div>
  );
}

type Props = { workspaceId: string; name: string; onSample: (assetId: string | null) => void };

export function Recorder({ workspaceId, name, onSample }: Props) {
  const r = useRecorder();
  const { uploads, uploadFiles } = useUploads(workspaceId, (id) => onSample(id));
  const upload = uploads.at(-1);
  const long = r.seconds >= MIN_SECONDS;

  useEffect(() => {
    if (!r.file) return;
    onSample(null);
    if (r.seconds >= MIN_SECONDS) void uploadFiles([r.file]);
  }, [r.file]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = r.state === "denied" ? "The browser did not allow the microphone. Allow it, or upload a recording instead."
    : r.state === "recording" ? (long ? "Long enough. Read to the end, or stop now." : `Keep reading. ${MIN_SECONDS} seconds are needed.`)
    : r.state === "done" && !long ? `That was ${r.seconds} seconds. Record again: ${MIN_SECONDS} are needed.`
    : upload?.status === "error" ? `Upload failed: ${upload.error ?? "try again"}`
    : upload?.status === "uploading" ? "Saving the recording…"
    : r.state === "done" ? "Recording saved. Play it back, or make the voice." : "Press Record, then read the script.";

  return (
    <div className="flex flex-col gap-4">
      <blockquote className="rounded-box border border-base-300 p-4 text-lg leading-relaxed">{script(name)}</blockquote>
      <div className="flex flex-col gap-3 rounded-box border border-base-300 p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-semibold">
            {r.state === "recording" && <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-error" />}
            {r.state === "recording" ? "Recording" : r.state === "done" ? "Recorded" : "Ready"}
          </span>
          <span className="text-sm tabular-nums">{clock(r.seconds)} <span className="text-secondary">/ {clock(MAX_SECONDS)} max</span></span>
        </div>
        <Meter seconds={r.seconds} />
        <p className={`text-sm ${r.state === "denied" || upload?.status === "error" ? "text-error" : ""}`} aria-live="polite">{status}</p>
        {r.url && r.state === "done" && <audio src={r.url} controls className="w-full" />}
        <div className="flex gap-2">
          {r.state === "recording"
            ? <Button color="primary" onClick={r.stop}>Stop</Button>
            : <Button color={r.state === "done" ? "neutral" : "primary"} variant={r.state === "done" ? "outline" : undefined} onClick={() => void r.start()}>{r.state === "done" ? "Record again" : "Record"}</Button>}
        </div>
      </div>
    </div>
  );
}
