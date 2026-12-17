import Link from "next/link";
import { NetDot } from "@/components/net-mark";
import { NETWORK_LABEL } from "@/components/composer/types";
import { workspacePath } from "@/lib/nav";
import { mediaSummary, postHref } from "@/lib/posts/groups";
import { madeInLabel } from "@/lib/outside/found";
import type { PostRow } from "@/lib/posts/list";
import { formatInZone } from "@/lib/time";
import { PostStatusChip } from "./status-chip";

const COLS = "md:grid md:grid-cols-[56px_minmax(0,1fr)_110px_140px_150px_190px] md:items-center md:gap-4";

function when(r: PostRow, tz: string): { line: string; note: string | null; error: boolean } {
  const at = (d: Date) => formatInZone(d, tz, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  if (r.group === "failed") return { line: r.scheduledAt ? at(r.scheduledAt) : at(r.updatedAt), note: r.error ?? "Open it to see what went wrong.", error: true };
  if (r.found) return { line: r.publishedAt ? at(r.publishedAt) : at(r.updatedAt), note: `Found ${at(r.found.at)}`, error: false };
  if (r.group === "published") return { line: r.publishedAt ? at(r.publishedAt) : at(r.updatedAt), note: `Live on ${r.channels.length} ${r.channels.length === 1 ? "channel" : "channels"}`, error: false };
  if (r.group === "scheduled") return { line: r.scheduledAt ? at(r.scheduledAt) : "Not set", note: null, error: false };
  return { line: `Edited ${at(r.updatedAt)}`, note: null, error: false };
}

function Channels({ channels }: { channels: PostRow["channels"] }) {
  if (!channels.length) return <span className="text-sm text-secondary">No channels</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {channels.slice(0, 5).map((c, i) => <span key={`${c.network}-${i}`} title={`${c.name} · ${NETWORK_LABEL[c.network] ?? c.network}`}><NetDot network={c.network} size={22} /></span>)}
      {channels.length > 5 && <span className="text-xs text-secondary">+{channels.length - 5}</span>}
    </span>
  );
}

/** A title made from the first words of the text says nothing the text does not. */
const titleIsText = (r: PostRow) => Boolean(r.text) && r.text.startsWith(r.title.replace(/…$/, "").trim());

const PhoneIcon = () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2" /><path d="M11 18h2" /></svg>;

/** "Made in the TikTok app": a post RocketEase found, not one it made. */
export function MadeInChip({ network }: { network: string }) {
  return <span className="inline-flex w-fit items-center gap-1 rounded-full border border-base-300 px-2 py-0.5 text-xs font-medium"><PhoneIcon />{madeInLabel(NETWORK_LABEL[network] ?? network)}</span>;
}

const TextIcon = () => <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" /></svg>;

function Row({ r, workspaceId, tz }: { r: PostRow; workspaceId: string; tz: string }) {
  const w = when(r, tz);
  return (
    <li>
      <Link href={workspacePath(workspaceId, postHref(r.status, r.id))} className={`flex gap-3 px-4 py-3 hover:bg-base-200 ${COLS}`}>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-field bg-base-200 text-secondary">
          {r.thumbUrl ? <img src={r.thumbUrl} alt="" className="h-full w-full object-cover" /> : <TextIcon />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          {titleIsText(r) ? <span className="line-clamp-2 font-semibold">{r.text}</span> : <>
            <span className="truncate font-semibold">{r.title}</span>
            <span className="truncate text-sm text-secondary">{r.text || "No text yet"}</span>
          </>}
          {r.found && <MadeInChip network={r.found.network} />}
          <span className="flex flex-wrap items-center gap-2 text-sm md:hidden"><PostStatusChip status={r.status} group={r.group} /><span className="text-secondary">{w.line}</span></span>
        </span>
        <span className="hidden text-sm md:block">{mediaSummary(r.mediaKinds)}</span>
        <span className="hidden md:block"><Channels channels={r.channels} /></span>
        <span className="hidden md:block"><PostStatusChip status={r.status} group={r.group} /></span>
        <span className="hidden flex-col gap-0.5 text-sm md:flex">
          <span>{w.line}</span>
          {w.note && <span className={`line-clamp-2 ${w.error ? "text-error" : "text-secondary"}`}>{w.note}</span>}
        </span>
      </Link>
    </li>
  );
}

export function PostsList({ rows, workspaceId, tz, emptyText }: { rows: PostRow[]; workspaceId: string; tz: string; emptyText: string }) {
  return (
    <div className="overflow-hidden rounded-box border border-base-300">
      <div className={`hidden border-b border-base-300 px-4 py-2.5 text-xs font-semibold text-secondary ${COLS}`} aria-hidden="true">
        <span /><span>Post</span><span>Media</span><span>Channels</span><span>Status</span><span>When</span>
      </div>
      <ul className="divide-y divide-base-300">
        {rows.length ? rows.map((r) => <Row key={r.id} r={r} workspaceId={workspaceId} tz={tz} />) : <li className="px-4 py-10 text-center text-sm text-secondary">{emptyText}</li>}
      </ul>
    </div>
  );
}
