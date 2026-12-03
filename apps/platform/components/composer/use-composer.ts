"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ValidationIssue } from "@rocketease/providers";
import { saveDraft, scheduleItem, type DraftInput } from "@/lib/actions/content";
import { requestApproval } from "@/lib/actions/approvals";
import { workspacePath } from "@/lib/nav";
import type { Approval, ComposerAsset, ComposerChannel, ComposerItem, Method, Override } from "./types";
import { useTitle } from "./use-title";
import { splitLink, withUtm, type Utm } from "./utm";
import { readMusicChoice, withMusic, type MusicChoice } from "@/lib/music/choice";
import { saveOnChange, saveOnOpen } from "./save-rules";

export type { Utm } from "./utm";

type Args = { workspaceId: string; timezone: string; item: ComposerItem; channels: ComposerChannel[]; assets: ComposerAsset[]; approval: Approval; tracking: Utm };

function defaultWhen(tz: string) {
  const step = 15 * 60_000;
  const d = new Date(Math.ceil((Date.now() + 60 * 60_000) / step) * step);
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(d);
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? "00";
  return { date: `${g("year")}-${g("month")}-${g("day")}`, time: `${g("hour")}:${g("minute")}` };
}

// These networks' settings have their own composer section, so they don't imply "Customize".
const OWN_SECTION = new Set(["tiktok", "youtube"]);

function initialCustomize(item: ComposerItem, channels: ComposerChannel[]) {
  const own = (id: string) => OWN_SECTION.has(channels.find((c) => c.id === id)?.network ?? "");
  // Music is the post's, written to every variant, so it never implies "Customize".
  return Object.entries(item.variants).some(([id, v]) => v.textOverride !== null || v.firstComment || (!own(id) && Object.keys(v.settings ?? {}).some((k) => k !== "music")));
}

/** What the post says: text, media, link, channels and their overrides. */
function useContent({ item, channels, assets, tracking }: Args) {
  const initialLink = splitLink(item.link, tracking);
  const [text, setText] = useState(item.sharedText);
  const [assetIds, setAssetIds] = useState<string[]>(item.sharedAssetIds);
  const [link, setLink] = useState(initialLink.base);
  const [utm, setUtmValue] = useState<Utm>(initialLink.utm);
  const [utmEdited, setUtmEdited] = useState(false);
  const setUtm = (v: Utm) => { setUtmEdited(true); setUtmValue(v); };
  const [selected, setSelected] = useState<string[]>(item.channelIds.length ? item.channelIds : channels.filter((c) => c.formats.length).slice(0, 6).map((c) => c.id));
  const [customize, setCustomize] = useState(() => initialCustomize(item, channels));
  const [overrides, setOverrides] = useState<Record<string, Override>>(Object.fromEntries(Object.entries(item.variants).map(([k, v]) => [k, { textOverride: v.textOverride, firstComment: v.firstComment ?? "", linkOverride: v.linkOverride, settings: v.settings ?? {} }])));
  const [music, setMusic] = useState<MusicChoice | null>(() => Object.values(item.variants).map((v) => readMusicChoice(v.settings)).find(Boolean) ?? null);
  const [syntheticFlag, setSyntheticFlag] = useState(item.syntheticFlag);
  const [syntheticNote, setSyntheticNote] = useState(item.syntheticNote);
  const effectiveLink = useMemo(() => withUtm(link, utm), [link, utm]);
  const toggleChannel = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return {
    text, setText, assetIds, setAssetIds, link, setLink, utm, setUtm, selected, toggleChannel, customize, setCustomize, overrides, setOverrides,
    music, setMusic, syntheticFlag, setSyntheticFlag, syntheticNote, setSyntheticNote, effectiveLink,
    selectedChannels: channels.filter((c) => selected.includes(c.id)),
    chosenAssets: assetIds.map((id) => assets.find((a) => a.id === id)).filter((a): a is ComposerAsset => Boolean(a)),
    utmFromDefaults: initialLink.fromDefaults && !utmEdited,
  };
}
type Content = ReturnType<typeof useContent>;

/** When and how it goes out. */
function useDelivery({ item, timezone, approval }: Args) {
  // A reopened draft never guesses a day: the one picked before was not kept, so a guess could post on the wrong day.
  const dw = item.saved ? { date: "", time: "" } : defaultWhen(timezone);
  const [method, setMethod] = useState<Method>(approval.required && approval.state !== "approved" ? "review" : "schedule");
  const [date, setDate] = useState(item.scheduledAtLocal?.slice(0, 10) ?? dw.date);
  const [time, setTime] = useState(item.scheduledAtLocal?.slice(11, 16) ?? dw.time);
  const [reviewer, setReviewer] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  // "YYYY-MM-DDTHH:mm" in the workspace timezone; empty means the policy window decides.
  const [reviewDue, setReviewDue] = useState("");
  return { method, setMethod, date, setDate, time, setTime, reviewer, setReviewer, reviewNote, setReviewNote, reviewDue, setReviewDue };
}
type Delivery = ReturnType<typeof useDelivery>;

/** The title always travels: an empty one is refused by the server, which is the authority. */
function draftInput({ workspaceId, item }: Args, c: Content, title: string): DraftInput {
  return {
    workspaceId, itemId: item.id, create: !item.saved, title, sharedText: c.text, sharedAssetIds: c.assetIds, link: c.effectiveLink || "", channelIds: c.selected,
    // Network settings (TikTok's privacy, YouTube's title) always travel; only text overrides follow "Customize".
    variants: Object.fromEntries(c.selected.map((id) => { const o = c.overrides[id]; const settings = withMusic(o?.settings ?? {}, c.music); return [id, c.customize && o ? { textOverride: o.textOverride, firstComment: o.firstComment || null, linkOverride: o.linkOverride, settings } : { textOverride: null, firstComment: null, linkOverride: null, settings }]; })),
    syntheticFlag: c.syntheticFlag, syntheticNote: c.syntheticNote || undefined,
  };
}

/** Once a new post is saved, its address names it, so a reload or a shared link opens the same post. */
function nameInUrl(id: string) {
  const url = new URL(window.location.href);
  if (url.searchParams.get("item") === id) return;
  url.search = `?item=${id}`;
  window.history.replaceState(null, "", url.toString());
}

/** Debounced autosave. A new post has no row until this first succeeds. */
function useAutosave(input: DraftInput, item: ComposerItem) {
  const [validation, setValidation] = useState<Record<string, ValidationIssue[]>>(Object.fromEntries(Object.entries(item.variants).map(([k, v]) => [k, v.validation])));
  const [save, setSave] = useState<{ saving: boolean; savedAt: string | null; error: string | null }>({ saving: false, savedAt: null, error: null });
  const firstRun = useRef(true);
  const [stored, setStored] = useState(item.saved);
  /** Resolves to the error, or null once saved. */
  const persist = async (): Promise<string | null> => {
    setSave((s) => ({ ...s, saving: true, error: null }));
    const r = await saveDraft(input);
    if ("validation" in r) {
      if (!item.saved) nameInUrl(item.id);
      setStored(true);
      setValidation(Object.fromEntries(Object.entries(r.validation).map(([k, v]) => [k, v.issues])));
      setSave({ saving: false, savedAt: r.savedAt, error: null });
      return null;
    }
    const error = r.error ?? "Could not save";
    setSave({ saving: false, savedAt: null, error });
    return error;
  };
  const key = JSON.stringify(input);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      if (saveOnOpen(input, item)) void persist();
      return;
    }
    if (!saveOnChange(input, item, stored)) return;
    const t = setTimeout(() => void persist(), 1200);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return { validation, save, persist, isSaved: stored };
}

function useSubmit({ workspaceId, item }: Args, persist: () => Promise<string | null>, d: Delivery, router: ReturnType<typeof useRouter>) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const submit = (m: Method) => {
    setSubmitError(null);
    start(async () => {
      const saveError = await persist();
      if (saveError) return setSubmitError(saveError);
      const detail = workspacePath(workspaceId, `posts/${item.id}`);
      if (m === "draft") return router.push(detail);
      const r = m === "review"
        ? await requestApproval({ workspaceId, itemId: item.id, assigneeUserId: d.reviewer || null, note: d.reviewNote || undefined, scheduleOnApprove: `${d.date}T${d.time}`, dueAt: d.reviewDue || undefined })
        : await scheduleItem({ workspaceId, itemId: item.id, when: m === "now" ? "now" : `${d.date}T${d.time}` });
      if (r.error) setSubmitError(r.error);
      else router.push(("redirect" in r && r.redirect) || detail);
    });
  };
  return { submitError, pending, submit };
}

export function useComposer(args: Args) {
  const router = useRouter();
  const c = useContent(args);
  const t = useTitle(args.item, args.timezone, c.text, c.chosenAssets.map((a) => a.kind));
  const d = useDelivery(args);
  const { validation, save, persist, isSaved } = useAutosave(draftInput(args, c, t.title), args.item);
  const s = useSubmit(args, persist, d, router);
  const issues = c.selected.flatMap((id) => (validation[id] ?? []).map((i) => ({ ...i, channelId: id })));
  return { ...c, ...t, ...d, ...s, validation, save, isSaved, persist, issues, router };
}

export type ComposerState = ReturnType<typeof useComposer>;
