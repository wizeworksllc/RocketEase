"use client";

/*
 * "Pick up where you left off" on a new post: the latest drafts and failed
 * posts, one click to open. Hidden for this visit with ×; it never blocks.
 */
import Link from "next/link";
import { useState } from "react";
import { Button } from "@wizeworks/silicaui-react";
import { workspacePath } from "@/lib/nav";
import { formatInZone } from "@/lib/time";
import type { ResumeItem } from "./types";

function Card({ r, workspaceId, timezone }: { r: ResumeItem; workspaceId: string; timezone: string }) {
  const failed = r.status === "failed";
  const when = formatInZone(new Date(r.updatedAt), timezone, { month: "short", day: "numeric" });
  return (
    <Link href={workspacePath(workspaceId, `create?item=${r.id}`)} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-field border border-base-300 bg-base-100 px-2.5 py-2 hover:border-base-content">
      <span className="h-9 w-9 shrink-0 overflow-hidden rounded-field bg-base-200">
        {r.thumbUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.thumbUrl} alt="" className="h-full w-full object-cover" />}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold">{r.title}</span>
        <span className={`text-xs ${failed ? "text-error" : "text-secondary"}`}>{failed ? `Failed · ${when}` : `Draft · edited ${when}`}</span>
      </span>
    </Link>
  );
}

export function PickUp({ workspaceId, items, timezone }: { workspaceId: string; items: ResumeItem[]; timezone: string }) {
  const [hidden, setHidden] = useState(false);
  if (hidden || items.length === 0) return null;
  return (
    <section aria-labelledby="pick-up-h" className="mt-4 flex flex-col gap-2 rounded-box border border-base-300 bg-base-200/40 p-3 lg:flex-row lg:items-center lg:gap-3">
      <h2 id="pick-up-h" className="shrink-0 text-sm font-semibold">Pick up where you left off</h2>
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
        {items.map((r) => <Card key={r.id} r={r} workspaceId={workspaceId} timezone={timezone} />)}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Link href={workspacePath(workspaceId, "posts?status=drafts")} className="text-sm font-semibold hover:underline">All drafts →</Link>
        <Button size="sm" variant="ghost" color="neutral" shape="square" aria-label="Hide for now" onClick={() => setHidden(true)}>×</Button>
      </div>
    </section>
  );
}
