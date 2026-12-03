"use client";

import Link from "next/link";
import { HelpPanel } from "@/components/shared/hint";
import { shortWhy } from "./why";

/** Why a number is missing, in a few words, with the fix one click away and the full reason behind "i". */
export function WhyLine({ reason, workspaceId, title }: { reason: string; workspaceId: string; title: string }) {
  const w = shortWhy(reason, workspaceId);
  return (
    <div className="flex flex-col gap-1 text-xs">
      <span className="text-secondary">{w.label}<HelpPanel title={title} label={`Why ${title} is unavailable`}><p className="mt-1 leading-relaxed">{reason}</p></HelpPanel></span>
      {w.href && <Link href={w.href} className="py-1 font-medium hover:underline">{w.cta} →</Link>}
    </div>
  );
}
