"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { AuditLogData } from "@/lib/audit/queries";
import { workspacePath } from "@/lib/nav";
import { actionLabel as label } from "@/lib/audit/note";

type Filters = AuditLogData["filters"];

/** The action, person and date filters, and the export button. */
export function AuditFilters({ data, base, q }: { data: AuditLogData; base: string; q: (patch: Partial<Filters> & { cursor?: string | null }) => string }) {
  const router = useRouter();
  return (
    <div className="flex flex-wrap items-end gap-2">
      <Field label="Action">
        <select className="select select-sm w-auto" value={data.filters.action} onChange={(e) => router.push(q({ action: e.target.value, cursor: null }))} aria-label="Filter by action">
          <option value="">All actions</option>
          {data.actions.map((a) => (
            <option key={a} value={a}>
              {label(a).group}{label(a).verb ? ` · ${label(a).verb}` : ""}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Person">
        <select className="select select-sm w-auto" value={data.filters.actor} onChange={(e) => router.push(q({ actor: e.target.value, cursor: null }))} aria-label="Filter by person">
          <option value="">Anyone</option>
          {data.actors.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="From">
        <input type="date" className="input input-sm w-auto" value={data.filters.from} onChange={(e) => router.push(q({ from: e.target.value, cursor: null }))} aria-label="From date" />
      </Field>
      <Field label="To">
        <input type="date" className="input input-sm w-auto" value={data.filters.to} onChange={(e) => router.push(q({ to: e.target.value, cursor: null }))} aria-label="To date" />
      </Field>
      {(data.filters.action || data.filters.actor || data.filters.from || data.filters.to) && (
        <Link href={base} className="btn btn-sm btn-ghost">
          Clear
        </Link>
      )}
      <span className="ml-auto flex items-center gap-3">
        <span className="text-xs text-secondary">{data.total.toLocaleString()} event{data.total === 1 ? "" : "s"}</span>
        {data.canExport && (
          <Link href={`${workspacePath(data.workspaceId, "audit/export")}?${new URLSearchParams(Object.entries(data.filters).filter(([, v]) => v)).toString()}`} className="btn btn-sm btn-primary">
            Export CSV
          </Link>
        )}
      </span>
    </div>
  );
}

function Field({ label: l, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-xs text-secondary">
      {l}
      {children}
    </label>
  );
}
