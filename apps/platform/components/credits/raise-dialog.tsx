"use client";

/*
 * "Raise this month's limit", opened where the limit stopped someone. One
 * click raises it and runs the job (`then`); someone who cannot raise it asks
 * the owners instead. Nothing here navigates except Stripe's payment page.
 */
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, Skeleton } from "@wizeworks/silicaui-react";
import { askOwnerForCredits, creditLimitInfo, raiseCreditLimit, startPlanForCredits, type CreditInfo } from "@/lib/actions/credit-limit";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { RaiseBody } from "./raise-body";
import { raiseChoices, shortBy } from "./raise-numbers";

const n = (v: number) => Math.round(v).toLocaleString("en-US");

export type RaiseDialogProps = {
  workspaceId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Credits the job on screen needs, or null from a page with no job. */
  needed: number | null;
  /** The job to run once the limit is raised, and what the button calls it ("make video"). */
  then?: { run: () => void; label: string };
};

function primaryLabel(info: CreditInfo, then: RaiseDialogProps["then"]) {
  if (info.mode === "needs_plan") return then ? `Start plan and ${then.label}` : "Start plan";
  return then ? `Raise limit and ${then.label}` : "Raise limit";
}

function describe(info: CreditInfo, needed: number | null) {
  const head = `${info.workspaceName} has used ${n(info.used)} of its ${n(info.cap)} credits this month.`;
  return needed ? `${head} This one needs about ${n(needed)}.` : `${head} The limit resets on ${info.resetsOn}.`;
}

export function RaiseCreditsDialog({ workspaceId, open, onOpenChange, needed, then }: RaiseDialogProps) {
  const path = usePathname();
  const { run, pending, notify } = useActionFeedback();
  const [info, setInfo] = useState<CreditInfo | null>(null);
  const [add, setAdd] = useState(0);
  const [keep, setKeep] = useState(false);

  useEffect(() => {
    if (!open) return;
    let live = true;
    creditLimitInfo({ workspaceId }).then((r) => {
      if (!live) return;
      if ("error" in r) { notify(r); onOpenChange(false); return; }
      setInfo(r);
      setAdd(raiseChoices(r.used, r.cap, needed)[0].add);
    });
    return () => { live = false; };
  }, [open, workspaceId, needed, notify, onOpenChange]);

  const choices = info ? raiseChoices(info.used, info.cap, needed) : [];
  const raise = () => run(() => raiseCreditLimit({ workspaceId, add, keep }), (r) => { if ("cap" in r) { onOpenChange(false); then?.run(); } });
  const plan = () => run(() => startPlanForCredits({ workspaceId, add, keep, returnPath: path }), (r) => { if ("url" in r && typeof r.url === "string") window.location.assign(r.url); });
  const ask = () => run(() => askOwnerForCredits({ workspaceId, needed: info ? shortBy(info.used, info.cap, needed) : 0, returnPath: path }), (r) => { if ("ok" in r) onOpenChange(false); });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-130">
        <DialogTitle>{info && !info.canRaise ? "Ask for more credits" : "Raise this month's limit"}</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-secondary">{info ? describe(info, needed) : "Checking this month's credits…"}</DialogDescription>
        {!info ? (
          <div className="mt-4 flex flex-col gap-2"><Skeleton className="h-2 w-full" /><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>
        ) : (
          <RaiseBody info={info} needed={needed ?? 0} choices={choices} add={add} setAdd={setAdd} keep={keep} setKeep={setKeep} />
        )}
        {info && (
          <div className="mt-5 flex flex-col gap-2">
            <div className="flex flex-wrap justify-between gap-2">
              <DialogClose><Button variant="ghost" color="neutral">Cancel</Button></DialogClose>
              {info.canRaise
                ? <Button color="primary" loading={pending} onClick={info.mode === "needs_plan" ? plan : raise}>{primaryLabel(info, then)}</Button>
                : <Button color="primary" loading={pending} onClick={ask}>Ask an owner</Button>}
            </div>
            <p className="text-xs text-secondary">{info.canRaise ? "Only organization owners and admins can raise it. We keep a record." : "Owners and admins get a message with a button that opens this window."}</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
