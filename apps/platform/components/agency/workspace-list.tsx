import Link from "next/link";
import { Badge, Table } from "@wizeworks/silicaui-react";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import type { WorkspaceSummary } from "@/lib/session";
import { workspacePath } from "@/lib/nav";
import { roleLabel } from "@/lib/role-label";
import { tzLabel } from "@/lib/time";

export type Attention = { channels: number; convs: { unresolved: number; assignedToMe: number }; approvals: { waiting: number; overdue: number } };
type Props = { list: WorkspaceSummary[]; attention: Map<string, Attention> };

const channelsText = (a?: Attention) => (a?.channels ? `${a.channels} connected` : "No channels yet");

function Conversations({ id, a }: { id: string; a?: Attention }) {
  if (!a?.convs.unresolved) return <span className="text-secondary">None open</span>;
  return <Link href={workspacePath(id, "inbox")} className="whitespace-nowrap hover:underline">{a.convs.unresolved} unresolved{a.convs.assignedToMe ? ` · ${a.convs.assignedToMe} yours` : ""}</Link>;
}

/** Overdue first, because that is the one that needs action today. */
function Approvals({ id, a }: { id: string; a?: Attention }) {
  const c = a?.approvals;
  if (!c || (!c.waiting && !c.overdue)) return <span className="text-secondary">None waiting</span>;
  const parts = [c.overdue ? `${c.overdue} overdue` : "", c.waiting ? `${c.waiting} waiting` : ""].filter(Boolean);
  return <Link href={workspacePath(id, c.overdue ? "approvals?tab=overdue" : "approvals")} className="whitespace-nowrap hover:underline">{parts.join(" · ")}</Link>;
}

const enter = (id: string) => <Link href={workspacePath(id)} className={buttonClasses({ color: "neutral", variant: "outline", size: "sm" })}>Enter</Link>;
const name = (w: WorkspaceSummary) => <>{w.name} {w.pinned && <Badge size="sm" variant="soft" color="neutral">Pinned</Badge>}</>;

/** Phones get one card per workspace; a seven-column table does not fit 390px. */
function Cards({ list, attention }: Props) {
  return (
    <ul className="mt-3 flex flex-col gap-3 md:hidden">
      {list.map((w) => (
        <li key={w.id} className="rounded-box border border-base-300 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-medium">{name(w)}</p>
              <p className="text-xs text-secondary">{roleLabel(w.role)} · {tzLabel(w.timezone)}</p>
            </div>
            {enter(w.id)}
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
            <div><dt className="text-xs text-secondary">Connections</dt><dd>{channelsText(attention.get(w.id))}</dd></div>
            <div><dt className="text-xs text-secondary">Conversations</dt><dd><Conversations id={w.id} a={attention.get(w.id)} /></dd></div>
            <div><dt className="text-xs text-secondary">Approvals</dt><dd><Approvals id={w.id} a={attention.get(w.id)} /></dd></div>
          </dl>
        </li>
      ))}
    </ul>
  );
}

export function WorkspaceList({ list, attention }: Props) {
  return (
    <>
      <Cards list={list} attention={attention} />
      <div className="mt-3 hidden md:block">
        <Table className="w-full">
          <thead>
            <tr><th>Workspace</th><th>Your role</th><th>Time zone</th><th>Connections</th><th>Conversations</th><th>Approvals</th><th className="text-right">Open</th></tr>
          </thead>
          <tbody>
            {list.map((w) => (
              <tr key={w.id}>
                <td className="font-medium">{name(w)}</td>
                <td>{roleLabel(w.role)}</td>
                <td>{tzLabel(w.timezone)}</td>
                <td className={attention.get(w.id)?.channels ? "" : "text-secondary"}>{channelsText(attention.get(w.id))}</td>
                <td><Conversations id={w.id} a={attention.get(w.id)} /></td>
                <td><Approvals id={w.id} a={attention.get(w.id)} /></td>
                <td className="text-right">{enter(w.id)}</td>
              </tr>
            ))}
          </tbody>
      </Table>
      </div>
    </>
  );
}
