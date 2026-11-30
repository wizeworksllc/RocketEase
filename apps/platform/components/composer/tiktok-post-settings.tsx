"use client";

import { useEffect, useState } from "react";
import { isDraft, PRIVACY_LABEL, TIKTOK_TEXT, type TikTokCreatorInfo, type TikTokPostSettings } from "@rocketease/providers/client";
import { Checkbox, Label } from "@wizeworks/silicaui-react";
import { tiktokCreatorInfo, type CreatorInfoResult } from "@/lib/actions/tiktok";
import { DeliveryChoice } from "./delivery-choice";
import { TikTokCommercial, TikTokDeclaration } from "./tiktok-commercial";
import type { ComposerChannel } from "./types";
import { Hint } from "@/components/shared/hint";

type Props = { workspaceId: string; channel: ComposerChannel; video: boolean; value: TikTokPostSettings; onChange: (v: TikTokPostSettings) => void };

/** Read creator_info every time this panel opens, as TikTok's guidelines require. */
function useCreatorInfo(workspaceId: string, channelId: string) {
  const [state, setState] = useState<CreatorInfoResult | null>(null);
  useEffect(() => {
    let live = true;
    tiktokCreatorInfo(workspaceId, channelId).then((r) => live && setState(r)).catch(() => live && setState({ error: "TikTok did not answer. Try again in a moment." }));
    return () => { live = false; };
  }, [workspaceId, channelId]);
  return state;
}

function Privacy({ id, info, audited, value, onChange }: { id: string; info: TikTokCreatorInfo; audited: boolean; value: TikTokPostSettings; onChange: (v: TikTokPostSettings) => void }) {
  const branded = Boolean(value.commercial && value.brandedContent);
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`${id}-privacy`}>Who can see this post</Label>
      <select id={`${id}-privacy`} className="select select-sm w-full" value={value.privacy ?? ""} onChange={(e) => onChange({ ...value, privacy: e.target.value || undefined })}>
        <option value="" disabled>Choose who can see this</option>
        {info.privacyOptions.map((p) => {
          const locked = (!audited && p !== "SELF_ONLY") || (branded && p === "SELF_ONLY");
          return (<option key={p} value={p} disabled={locked}>{PRIVACY_LABEL[p] ?? p}</option>);
        })}
      </select>
      {branded && <p className="text-xs text-secondary">{TIKTOK_TEXT.brandedNotPrivate}</p>}
      {!audited && <p className="text-xs text-secondary/70">TikTok has not reviewed RocketEase yet, so posts can only be Only me, and the TikTok account must be private.</p>}
    </div>
  );
}

function Interactions({ info, video, value, onChange }: { info: TikTokCreatorInfo; video: boolean; value: TikTokPostSettings; onChange: (v: TikTokPostSettings) => void }) {
  const rows: { key: "allowComment" | "allowDuet" | "allowStitch"; label: string; off: boolean }[] = [
    { key: "allowComment", label: "Comments", off: info.commentDisabled },
    ...(video ? [{ key: "allowDuet" as const, label: "Duet", off: info.duetDisabled }, { key: "allowStitch" as const, label: "Stitch", off: info.stitchDisabled }] : []),
  ];
  return (
    <fieldset className="flex flex-col gap-1.5 text-sm">
      <legend className="mb-1 text-sm font-semibold">Allow people to</legend>
      <div className="flex flex-wrap gap-4">
        {rows.map((r) => (
          <Hint key={r.key} text={r.off ? `${r.label} is turned off for this account in TikTok.` : undefined}>
            <label className={`flex items-center gap-2 ${r.off ? "opacity-50" : ""}`}>
              <Checkbox checked={!r.off && Boolean(value[r.key])} disabled={r.off} onChange={() => onChange({ ...value, [r.key]: !value[r.key] })} />{r.label}
            </label>
          </Hint>
        ))}
      </div>
    </fieldset>
  );
}

function Creator({ info }: { info: TikTokCreatorInfo }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {info.avatarUrl && <img src={info.avatarUrl} alt="" className="size-6 rounded-full" />}
      <span>Posting to TikTok as <span className="font-semibold">{info.nickname}</span>{info.username ? ` (@${info.username})` : ""}</span>
    </div>
  );
}

/** Every setting TikTok's Direct Post guidelines ask the post screen for, with no defaults chosen for the person. */
export function TikTokPostSettingsPanel({ workspaceId, channel, video, value, onChange }: Props) {
  const r = useCreatorInfo(workspaceId, channel.id);
  const id = `tt-${channel.id}`;
  const draft = isDraft(value);
  return (
    <div className="flex flex-col gap-4 rounded-box border border-base-300 p-4" aria-label={`TikTok settings for ${channel.name}`}>
      <h3 className="text-sm font-semibold">TikTok · {channel.name}</h3>
      {!r && <p className="text-xs text-secondary/70">Reading this account&apos;s TikTok settings…</p>}
      {r && "error" in r && <p role="alert" className="rounded-field bg-error/10 px-3 py-2 text-xs text-error">{r.error} TikTok will not take this post until that is fixed.</p>}
      {r && "info" in r && (
        <>
          <Creator info={r.info} />
          <DeliveryChoice channelId={channel.id} network="tiktok" value={value.delivery} onChange={(delivery) => onChange({ ...value, delivery })} />
          {draft ? (<p className="text-xs text-secondary/70">{TIKTOK_TEXT.draft} You choose who can see it there.</p>) : (
            <>
              <Privacy id={id} info={r.info} audited={r.audited} value={value} onChange={onChange} />
              <Interactions info={r.info} video={video} value={value} onChange={onChange} />
              <TikTokCommercial id={id} value={value} onChange={onChange} />
              {video && r.info.maxVideoSeconds && <p className="text-xs text-secondary/70">This account can post videos up to {r.info.maxVideoSeconds} seconds.</p>}
              <p className="text-xs text-secondary/70">{TIKTOK_TEXT.processing}</p>
              <TikTokDeclaration value={value} />
            </>
          )}
        </>
      )}
    </div>
  );
}
