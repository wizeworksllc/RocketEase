"use client";

import { useState } from "react";
import { Button, Input, Label, Switch } from "@wizeworks/silicaui-react";
import { NetMark } from "../net-mark";
import { EMPTY_OVERRIDE, type ComposerChannel } from "./types";
import type { ComposerState } from "./use-composer";

// YouTube's own limit on snippet.title (packages/providers youtube TITLE_MAX).
const YOUTUBE_TITLE_MAX = 100;

const without = (settings: Record<string, unknown>, key: string) => Object.fromEntries(Object.entries(settings).filter(([k]) => k !== key));

function Count({ n }: { n: number }) {
  return <span className={n > YOUTUBE_TITLE_MAX ? "font-semibold text-error" : "text-secondary"}>({n} / {YOUTUBE_TITLE_MAX})</span>;
}

/** The post title unless this channel is given its own; the override is the variant's settings.title. */
function YouTubeTitle({ s, channel, named }: { s: ComposerState; channel: ComposerChannel; named: boolean }) {
  const settings = s.overrides[channel.id]?.settings ?? {};
  const own = typeof settings.title === "string" ? settings.title : null;
  const [open, setOpen] = useState(own !== null);
  const set = (title: string | null) =>
    s.setOverrides((o) => {
      const prev = o[channel.id] ?? EMPTY_OVERRIDE;
      return { ...o, [channel.id]: { ...prev, settings: title === null ? without(prev.settings, "title") : { ...prev.settings, title } } };
    });
  const label = `YouTube title${named ? ` · ${channel.name}` : ""}`;
  if (!open)
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="flex items-center gap-2"><NetMark network="youtube" size={16} /><span><span className="font-semibold">{label}:</span> same as the post title <Count n={s.title.length} /></span></span>
        <Button size="sm" variant="outline" color="neutral" onClick={() => { set(s.title); setOpen(true); }}>Use a different one</Button>
      </div>
    );
  const id = `yt-title-${channel.id}`;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor={id} className="flex items-center gap-2 text-sm font-semibold"><NetMark network="youtube" size={16} />{label}</Label>
        <Button size="sm" variant="ghost" color="neutral" onClick={() => { set(null); setOpen(false); }}>Use the post title</Button>
      </div>
      <Input id={id} value={own ?? ""} onChange={(e) => set(e.target.value)} placeholder={s.title} />
      <span className="text-right text-xs"><Count n={(own ?? "").length} /></span>
    </div>
  );
}

/** YouTube alerts subscribers unless the upload says not to; off stores settings.notifySubscribers = false. */
function SubscriberAlert({ s, channel, named }: { s: ComposerState; channel: ComposerChannel; named: boolean }) {
  const tell = s.overrides[channel.id]?.settings?.notifySubscribers !== false;
  const set = (on: boolean) =>
    s.setOverrides((o) => {
      const prev = o[channel.id] ?? EMPTY_OVERRIDE;
      return { ...o, [channel.id]: { ...prev, settings: on ? without(prev.settings, "notifySubscribers") : { ...prev.settings, notifySubscribers: false } } };
    });
  return (
    <label className="flex items-center justify-between gap-2 text-sm">
      <span className="flex items-center gap-2"><NetMark network="youtube" size={16} /><span><span className="font-semibold">Tell subscribers{named ? ` · ${channel.name}` : ""}</span>{tell ? "" : <span className="text-secondary"> · no alert for this video</span>}</span></span>
      <Switch checked={tell} onCheckedChange={(v: boolean) => set(v)} aria-label={`Tell subscribers${named ? ` on ${channel.name}` : ""}`} />
    </label>
  );
}

/** One line per selected YouTube channel, under the post title it defaults to. */
export function YouTubeSection({ s }: { s: ComposerState }) {
  const youtube = s.selectedChannels.filter((c) => c.network === "youtube");
  if (!youtube.length) return null;
  return (
    <div className="mt-3 flex flex-col gap-3">
      {youtube.map((c) => (
        <div key={c.id} className="flex flex-col gap-2">
          <YouTubeTitle s={s} channel={c} named={youtube.length > 1} />
          <SubscriberAlert s={s} channel={c} named={youtube.length > 1} />
        </div>
      ))}
    </div>
  );
}
