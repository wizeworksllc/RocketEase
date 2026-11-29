"use client";

import { commercialLabel, declarationNeedsBrandedPolicy, TIKTOK_LINKS, TIKTOK_TEXT, type TikTokPostSettings } from "@rocketease/providers/client";
import { Checkbox, Switch } from "@wizeworks/silicaui-react";

type Props = { id: string; value: TikTokPostSettings; onChange: (v: TikTokPostSettings) => void };

/** TikTok's commercial content disclosure: off by default; once on, at least one kind must be chosen. */
export function TikTokCommercial({ id, value, onChange }: Props) {
  const on = Boolean(value.commercial);
  const noChoice = on && !value.yourBrand && !value.brandedContent;
  const isPrivate = value.privacy === "SELF_ONLY";
  const label = commercialLabel(value);
  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center justify-between gap-3 text-sm font-semibold">
        Disclose commercial content
        <Switch checked={on} onCheckedChange={(v: boolean) => onChange({ ...value, commercial: v, ...(v ? {} : { yourBrand: false, brandedContent: false }) })} aria-describedby={`${id}-commercial-hint`} />
      </label>
      <p id={`${id}-commercial-hint`} className="text-xs text-secondary/70">Turn on if this post promotes you, a brand, a product or a service.</p>
      {on && (
        <div className="flex flex-col gap-2 rounded-field border border-base-300 p-3 text-sm" title={noChoice ? TIKTOK_TEXT.needCommercialChoice : undefined}>
          <label className="flex items-start gap-2"><Checkbox checked={Boolean(value.yourBrand)} onChange={() => onChange({ ...value, yourBrand: !value.yourBrand })} /><span><span className="font-medium">Your brand</span><br /><span className="text-xs text-secondary/70">You are promoting yourself or your own business.</span></span></label>
          <label className={`flex items-start gap-2 ${isPrivate ? "opacity-50" : ""}`} title={isPrivate ? TIKTOK_TEXT.brandedNotPrivate : undefined}>
            <Checkbox checked={Boolean(value.brandedContent)} disabled={isPrivate} onChange={() => onChange({ ...value, brandedContent: !value.brandedContent })} />
            <span><span className="font-medium">Branded content</span><br /><span className="text-xs text-secondary/70">You are promoting another brand or a third party.</span></span>
          </label>
          {isPrivate && <p className="text-xs text-secondary/70">{TIKTOK_TEXT.brandedNotPrivate}</p>}
          {noChoice && <p className="text-xs text-error">{TIKTOK_TEXT.needCommercialChoice}</p>}
          {label && <p className="text-xs">{label}</p>}
        </div>
      )}
    </div>
  );
}

/** The declaration TikTok requires right before posting, with the policies it names. */
export function TikTokDeclaration({ value }: { value: TikTokPostSettings }) {
  const link = (href: string, text: string) => (<a href={href} target="_blank" rel="noreferrer" className="underline">{text}</a>);
  return (
    <p className="text-xs text-secondary">
      By posting, you agree to TikTok&apos;s{" "}
      {declarationNeedsBrandedPolicy(value) ? (<>{link(TIKTOK_LINKS.brandedContent, "Branded Content Policy")} and {link(TIKTOK_LINKS.music, "Music Usage Confirmation")}.</>) : link(TIKTOK_LINKS.music, "Music Usage Confirmation")}
    </p>
  );
}
