"use client";

/*
 * State for "Person talking". Every change saves itself a moment later, so
 * there is no Save button; "Make video" saves first, so what is made is
 * always what is on screen. While a video is being made the page refreshes
 * itself, so each line ticks over without a reload.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { UgcBrief, UgcCaptions, UgcEndCard } from "@/db/schema/ugc";
import { makeUgcVideo, saveUgcVideo, stopUgcVideo } from "@/lib/actions/ugc";
import { putVideoInPost } from "@/lib/actions/ugc-post";
import { writeUgcScript } from "@/lib/actions/ugc-script";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { scriptIssues } from "@/lib/ugc/rules";
import { useUgcLines } from "./use-lines";
import type { TalkingData } from "./types";

const REFRESH_MS = 6000;
const SAVE_AFTER_MS = 800;

function useLiveRefresh(on: boolean, refresh: () => void) {
  useEffect(() => {
    if (!on) return;
    const t = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(t);
  }, [on, refresh]);
}

const startBrief = (d: TalkingData): UgcBrief => d.brief ?? { product: d.brandBrief, audience: "", angle: "problem_solution", seconds: 30 };

export function useTalking(data: TalkingData) {
  const { run, pending, router } = useActionFeedback();
  const [dirty, setDirty] = useState(false);
  const markDirty = useCallback(() => setDirty(true), []);
  const script = useUgcLines(data.lines, markDirty);
  const [title, setTitle] = useState(data.title);
  const [presenterId, setPresenterId] = useState(data.presenterId);
  const [voice, setVoice] = useState({ modelKey: data.voiceModelKey, vendorVoice: data.vendorVoice });
  const [brief, setBrief] = useState<UgcBrief>(() => startBrief(data));
  const [captions, setCaptions] = useState<UgcCaptions>(data.captions);
  const [endCard, setEndCard] = useState<UgcEndCard>(data.endCard);

  // A server change (a written script) replaces local state only when nothing is unsaved.
  const { setLines } = script;
  useEffect(() => {
    if (dirty) return;
    setTitle(data.title);
    setLines(data.lines);
  }, [data.title, data.lines, dirty, setLines]);
  useLiveRefresh(data.state === "rendering", router.refresh);

  const touch = <T,>(set: (v: T) => void) => (v: T) => { set(v); setDirty(true); };
  const ids = { workspaceId: data.workspaceId, ugcId: data.ugcId };
  const payload = () => ({ ...ids, title: title.trim() || "New video", presenterId, voiceModelKey: voice.modelKey, vendorVoice: voice.vendorVoice, usage: data.usage, lines: script.lines, brief, captions, endCard });
  const latest = useRef(payload);
  latest.current = payload;

  // Quiet autosave: no toast on success, a toast only when it fails.
  useEffect(() => {
    if (!dirty || data.state === "rendering") return;
    const t = setTimeout(async () => {
      const r = await saveUgcVideo(latest.current());
      // Refresh so the length and cost on the right follow the script.
      if (!r.error) { setDirty(false); router.refresh(); }
    }, SAVE_AFTER_MS);
    return () => clearTimeout(t);
  }, [dirty, data.state, title, presenterId, voice, brief, captions, endCard, script.lines, router]);

  const issues = useMemo(() => scriptIssues(script.lines), [script.lines]);
  const saveFirst = async () => {
    const saved = await saveUgcVideo(latest.current());
    if (!saved.error) setDirty(false);
    return saved;
  };

  return {
    ...script,
    title, setTitle: touch(setTitle),
    presenterId, setPresenterId: touch(setPresenterId),
    voice, setVoice: touch(setVoice),
    brief, setBrief: touch(setBrief),
    captions, setCaptions: touch(setCaptions),
    endCard, setEndCard: touch(setEndCard),
    dirty, pending, rendering: data.state === "rendering", issues,
    make: () => run(async () => {
      const saved = await saveFirst();
      return saved.error ? saved : makeUgcVideo(ids);
    }),
    stop: () => run(() => stopUgcVideo(ids)),
    write: () => run(async () => {
      const saved = await saveFirst();
      return saved.error ? saved : writeUgcScript({ ...ids, product: brief.product, audience: brief.audience, angle: "problem_solution", seconds: brief.seconds });
    }),
    usePost: () => run(async () => {
      const saved = await saveFirst();
      return saved.error ? saved : putVideoInPost(ids);
    }, (r) => { if ("href" in r && r.href) router.push(r.href); }),
  };
}

export type TalkingState = ReturnType<typeof useTalking>;
