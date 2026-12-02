"use client";

/*
 * Record a voice sample in the browser. Chrome records webm and Safari mp4;
 * the media worker converts either one before the copy is made.
 * Stops on its own at MAX_SECONDS, so a forgotten recording stays small.
 */
import { useEffect, useRef, useState } from "react";

export const MAX_SECONDS = 60;
export type RecorderState = "idle" | "recording" | "done" | "denied";

export function useRecorder() {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => () => { if (timer.current) clearInterval(timer.current); rec.current?.stream.getTracks().forEach((t) => t.stop()); }, []);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    if (rec.current?.state === "recording") rec.current.stop();
  };

  const start = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null);
    if (!stream) return setState("denied");
    const r = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    r.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    r.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const type = (r.mimeType || "audio/webm").split(";")[0];
      const blob = new Blob(chunks, { type });
      setFile(new File([blob], `voice-sample.${type.endsWith("mp4") ? "m4a" : "webm"}`, { type }));
      setUrl(URL.createObjectURL(blob));
      setState("done");
    };
    rec.current = r;
    const began = Date.now();
    setSeconds(0);
    setFile(null);
    setState("recording");
    r.start();
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - began) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) stop();
    }, 250);
  };

  return { state, seconds, file, url, start, stop };
}
