"use client";

import { cloneElement, type ReactElement } from "react";
import { Hint } from "./hint";

type Disableable = { disabled?: boolean; "aria-disabled"?: boolean };

export type WhyNotProps = {
  /** The capability reason (`capabilities.reasons`). No reason = the control renders untouched. */
  reason?: string | null;
  children: ReactElement<Disableable>;
  side?: "top" | "bottom" | "left" | "right";
};

/**
 * A control the network can't do: disabled, with the declared reason on hover
 * and on keyboard focus. The wrapper span carries the tooltip because a
 * disabled element fires no pointer events of its own.
 */
export function WhyNot({ reason, children, side = "top" }: WhyNotProps) {
  if (!reason) return children;
  return (
    <Hint text={reason} side={side}>
      <span tabIndex={0} aria-label={reason} className="inline-flex cursor-not-allowed">
        {cloneElement(children, { disabled: true, "aria-disabled": true })}
      </span>
    </Hint>
  );
}

export type CapabilityItem = { label: string; ok: boolean; reason?: string | null };

/** Capability list for a channel: supported items plain, unsupported ones muted with their reason. */
export function CapabilityList({ items, className }: { items: CapabilityItem[]; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-x-3 gap-y-1 text-sm ${className ?? ""}`}>
      {items.map((i) => (
        <li key={i.label}>{i.ok ? <span className="text-secondary">✓ {i.label}</span> : <Unsupported label={i.label} reason={i.reason} />}</li>
      ))}
    </ul>
  );
}

function Unsupported({ label, reason }: { label: string; reason?: string | null }) {
  if (!reason) return <span className="text-secondary">— {label}</span>;
  return (
    <Hint text={reason}>
      <span tabIndex={0} aria-disabled className="cursor-help text-secondary underline decoration-dotted underline-offset-4" aria-label={`${label} unavailable: ${reason}`}>— {label}</span>
    </Hint>
  );
}
