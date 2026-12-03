"use client";

import Link from "next/link";
import type { AuditLogData } from "@/lib/audit/queries";
import { workspacePath } from "@/lib/nav";
import { AuditFilters } from "./audit/filters";
import { AuditList, AuditTable } from "./audit/rows";

type Props = { data: AuditLogData; timezone: string };

export function AuditLog({ data, timezone }: Props) {
  const base = workspacePath(data.workspaceId, "settings/audit");
  const q = (patch: Partial<AuditLogData["filters"]> & { cursor?: string | null }) => {
    const next = new URLSearchParams();
    const f = { ...data.filters, ...patch };
    for (const [k, v] of Object.entries(f)) if (v) next.set(k, String(v));
    if (patch.cursor) next.set("cursor", patch.cursor);
    return `${base}?${next.toString()}`;
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      <p className="max-w-140 text-sm text-secondary">
        Every recorded action in this workspace, newest first. Rows are append-only — nothing here can be edited or deleted, including by an owner.
      </p>
      <AuditFilters data={data} base={base} q={q} />
      {data.rows.length === 0 ? (
        <p className="rounded-box border border-base-300 px-4 py-10 text-center text-sm text-secondary">
          {data.total === 0 && !data.filters.action && !data.filters.actor ? "Nothing has been recorded in this workspace yet." : "No events match these filters."}
        </p>
      ) : (
        <>
          <AuditTable rows={data.rows} timezone={timezone} />
          <AuditList rows={data.rows} timezone={timezone} />
        </>
      )}
      {data.nextCursor && (
        <Link href={q({ cursor: data.nextCursor })} className="btn btn-sm btn-outline self-start">
          Show older
        </Link>
      )}
    </div>
  );
}
