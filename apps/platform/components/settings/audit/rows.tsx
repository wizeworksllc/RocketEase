import type { AuditLogData } from "@/lib/audit/queries";
import { actionLabel as label, humanize } from "@/lib/audit/note";

type Row = AuditLogData["rows"][number];

const stamp = (d: Date, tz: string) =>
  d.toLocaleString("en-US", { timeZone: tz, year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function What({ r }: { r: Row }) {
  const a = label(r.action);
  return (
    <>
      <span className="font-medium">{a.group}</span>
      {a.verb && <span className="text-secondary"> · {a.verb}</span>}
      {r.result !== "ok" && <span className="ml-2 text-xs font-medium text-error">! {r.result}</span>}
    </>
  );
}

const target = (r: Row) => (r.targetType ? humanize(r.targetType) : null);

/** Wide screens: one row per event, five columns. */
export function AuditTable({ rows, timezone }: { rows: Row[]; timezone: string }) {
  return (
    <div className="hidden overflow-x-auto rounded-box border border-base-300 md:block">
      <table className="w-full text-sm">
        <thead className="text-xs text-secondary">
          <tr className="border-b border-base-300">
            {["When", "Action", "Person", "Target", "Detail"].map((h) => <th key={h} className="px-3 py-2 text-left font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y divide-base-300">
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap px-3 py-2 text-xs text-secondary">{stamp(r.createdAt, timezone)}</td>
              <td className="px-3 py-2"><What r={r} /></td>
              <td className="px-3 py-2">{r.actorName}</td>
              <td className="px-3 py-2 text-xs text-secondary">
                {target(r) ?? "—"}
                {r.targetId && <span className="block font-mono text-secondary" title={r.targetId}>{r.targetId.slice(0, 8)}</span>}
              </td>
              <td className="px-3 py-2 text-xs text-secondary">{r.note ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Phones: five columns do not fit 390px, so each event is two short lines. */
export function AuditList({ rows, timezone }: { rows: Row[]; timezone: string }) {
  return (
    <ul className="divide-y divide-base-300 rounded-box border border-base-300 md:hidden">
      {rows.map((r) => (
        <li key={r.id} className="px-4 py-3 text-sm">
          <div><What r={r} /></div>
          <div className="mt-0.5 text-xs text-secondary">{r.actorName} · {stamp(r.createdAt, timezone)}{target(r) ? ` · ${target(r)}` : ""}</div>
          {r.note && <div className="mt-0.5 text-xs break-words text-secondary">{r.note}</div>}
        </li>
      ))}
    </ul>
  );
}
