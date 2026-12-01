"use client";

/*
 * The UGC editor's state. Edits are local until Save; "Make video" saves
 * first, so what is made is always what is on screen. While a video is being
 * made the page refreshes itself, so takes tick over without a reload.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { makeUgcVideo, saveUgcVideo, stopUgcVideo } from "@/lib/actions/ugc";
import { writeUgcScript } from "@/lib/actions/ugc-script";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { scriptIssues } from "@/lib/ugc/rules";
import type { Angle } from "@/lib/ugc/angles";
import type { UgcEditorData } from "./types";
import { useUgcLines } from "./use-ugc-lines";

const REFRESH_MS = 8000;

export type Brief = { product: string; audience: string; angle: Angle; seconds: number };

/** Re-reads the page every few seconds while takes are being made. */
function useLiveRefresh(on: boolean, refresh: () => void) {
  useEffect(() => {
    if (!on) return;
    const t = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(t);
  }, [on, refresh]);
}

export function useUgcEditor(data: UgcEditorData) {
  const { run, pending, router } = useActionFeedback();
  const [dirty, setDirty] = useState(false);
  const markDirty = useCallback(() => setDirty(true), []);
  const script = useUgcLines(data.lines, markDirty);
  const [title, setTitle] = useState(data.title);
  const [presenterId, setPresenterId] = useState(data.presenterId);
  const [voice, setVoice] = useState({ modelKey: data.voiceModelKey, vendorVoice: data.vendorVoice });
  const [usage, setUsage] = useState(data.usage);

  // A server change (a drafted script) replaces local state only when nothing is unsaved.
  const { setLines } = script;
  useEffect(() => {
    if (dirty) return;
    setTitle(data.title);
    setLines(data.lines);
  }, [data.title, data.lines, dirty, setLines]);
  useLiveRefresh(data.state === "rendering", router.refresh);

  const touch = <T,>(set: (v: T) => void) => (v: T) => { set(v); setDirty(true); };
  const ids = { workspaceId: data.workspaceId, ugcId: data.ugcId };
  const payload = () => ({ ...ids, title, presenterId, voiceModelKey: voice.modelKey, vendorVoice: voice.vendorVoice, usage, lines: script.lines });
  const clean = (r: { error?: string }) => { if (!r.error) setDirty(false); };
  const issues = useMemo(() => scriptIssues(script.lines), [script.lines]);

  return {
    ...script,
    title, setTitle: touch(setTitle),
    presenterId, setPresenterId: touch(setPresenterId),
    voice, setVoice: touch(setVoice),
    usage, setUsage: touch(setUsage),
    dirty, pending, rendering: data.state === "rendering",
    issues,
    save: () => run(() => saveUgcVideo(payload()), clean),
    make: () => run(async () => {
      const saved = await saveUgcVideo(payload());
      if (saved.error) return saved;
      setDirty(false);
      return makeUgcVideo(ids);
    }),
    stop: () => run(() => stopUgcVideo(ids)),
    draft: (b: Brief) => run(() => writeUgcScript({ ...ids, ...b }), clean),
  };
}

export type UgcEditorState = ReturnType<typeof useUgcEditor>;
