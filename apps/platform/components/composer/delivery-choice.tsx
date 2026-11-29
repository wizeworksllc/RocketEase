"use client";

import { DRAFT_SUPPORT } from "@rocketease/providers/client";
import { Radio } from "@wizeworks/silicaui-react";
import { NETWORK_LABEL } from "./types";

type Props = { channelId: string; network: string; value: "direct" | "draft" | undefined; onChange: (v: "direct" | "draft") => void };

/** Shown only where DRAFT_SUPPORT says the network keeps drafts the owner can finish. */
export function DeliveryChoice({ channelId, network, value, onChange }: Props) {
  const support = DRAFT_SUPPORT[network];
  if (!support?.draft) return null;
  const label = NETWORK_LABEL[network] ?? network;
  const current = value ?? "direct";
  return (
    <fieldset className="flex flex-col gap-2 text-sm">
      <legend className="mb-1 text-sm font-semibold">How it goes to {label}</legend>
      <label className="flex items-center gap-2"><Radio name={`delivery-${channelId}`} checked={current === "direct"} onChange={() => onChange("direct")} />Post it on {label}</label>
      <label className="flex items-center gap-2"><Radio name={`delivery-${channelId}`} checked={current === "draft"} onChange={() => onChange("draft")} />Send it to {label} as a draft</label>
      {current === "draft" && <p className="text-xs text-secondary/70">You finish and post it yourself, from {support.where}.</p>}
    </fieldset>
  );
}
