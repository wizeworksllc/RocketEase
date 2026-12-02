"use client";

/* "Raise limit" beside a usage meter, for pages with no job waiting (Settings). */
import { Button } from "@wizeworks/silicaui-react";
import { RaiseCreditsDialog } from "./raise-dialog";
import { useCreditRaise } from "./use-credit-raise";

export function RaiseLimitButton({ workspaceId }: { workspaceId: string }) {
  const raise = useCreditRaise(workspaceId);
  return (
    <>
      <Button size="sm" variant="outline" color="neutral" onClick={() => raise.setOpen(true)}>Raise limit</Button>
      <RaiseCreditsDialog workspaceId={workspaceId} open={raise.open} onOpenChange={raise.setOpen} needed={null} />
    </>
  );
}
