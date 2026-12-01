"use client";

/* Saved presenters. Retiring is a record: videos already made keep their history. */
import { ConfirmDialog } from "@/components/confirm-dialog";
import { revokePresenter } from "@/lib/actions/presenters";
import { useActionFeedback } from "@/lib/use-action-feedback";
import type { PresentersData } from "./types";

export function PresenterList({ data }: { data: PresentersData }) {
  const { run, pending } = useActionFeedback();
  if (data.presenters.length === 0) return <p className="text-sm text-secondary">No presenters yet. Make one below.</p>;
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-6">
      {data.presenters.map((p) => {
        const real = p.kind === "likeness";
        return (
          <li key={p.id} className="flex flex-col gap-1 rounded-box border border-base-300 p-2">
            <span className="block aspect-9/16 w-full overflow-hidden rounded-field bg-base-200">{p.portraitUrl && <img src={p.portraitUrl} alt={p.label} className="h-full w-full object-cover" />}</span>
            <span className="truncate text-sm font-semibold">{p.label}</span>
            <span className="text-xs text-secondary">{p.note}</span>
            {!p.usable && <span className="text-xs text-error">! {p.reason}</span>}
            {(!real || data.isOwner) && (
              <ConfirmDialog
                trigger={<button type="button" className="mt-1 self-start text-xs text-secondary underline disabled:opacity-50" disabled={pending}>{real ? "Withdraw consent" : "Retire"}</button>}
                title={real ? `Withdraw consent for ${p.label}?` : `Retire ${p.label}?`}
                description="They can't present in any new take. Videos already made stay as they are. This can't be undone; add them again to use them again."
                confirmLabel={real ? "Withdraw" : "Retire"}
                onConfirm={() => run(() => revokePresenter({ workspaceId: data.workspaceId, presenterId: p.id }))}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
