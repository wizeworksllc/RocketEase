"use client";

/*
 * One raise window for the whole workspace. Anything that hits the monthly
 * cap calls `offer` with the job to run again, so the fix is one click on the
 * page where it happened.
 */
import { useCallback, useMemo, useState } from "react";
import { CreditOfferContext, type OfferThen } from "./offer-context";
import { RaiseCreditsDialog } from "./raise-dialog";

export function CreditRaiseProvider({ workspaceId, children }: { workspaceId: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [then, setThen] = useState<OfferThen | undefined>(undefined);
  const offer = useCallback((next?: OfferThen) => { setThen(next); setOpen(true); }, []);
  const host = useMemo(() => ({ offer }), [offer]);
  return (
    <CreditOfferContext.Provider value={host}>
      {children}
      <RaiseCreditsDialog workspaceId={workspaceId} open={open} onOpenChange={setOpen} needed={null} then={then} />
    </CreditOfferContext.Provider>
  );
}
