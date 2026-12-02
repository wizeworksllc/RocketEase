"use client";

/*
 * Opens the raise window from a link (`?raise=credits`, the owner's
 * notification) and finishes a raise after Stripe Checkout sends the browser
 * back (`?credits=…&session=…`), then runs the job that was waiting.
 */
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { raiseCreditLimit } from "@/lib/actions/credit-limit";
import { useActionFeedback } from "@/lib/use-action-feedback";

export function useCreditRaise(workspaceId: string, then?: () => void) {
  const params = useSearchParams();
  const path = usePathname();
  const router = useRouter();
  const { notify } = useActionFeedback();
  const [open, setOpen] = useState(false);
  const done = useRef("");
  const thenRef = useRef(then);
  thenRef.current = then;

  useEffect(() => {
    const key = params.toString();
    if (!key || done.current === key) return;
    done.current = key;
    if (params.get("raise") === "credits") { setOpen(true); router.replace(path); return; }
    const session = params.get("session");
    const add = Number(params.get("credits"));
    if (!session || !(add > 0)) return;
    router.replace(path);
    raiseCreditLimit({ workspaceId, add, keep: params.get("keep") === "1", checkoutSessionId: session }).then((r) => {
      notify(r);
      if ("cap" in r) thenRef.current?.();
      router.refresh();
    });
  }, [params, path, router, workspaceId, notify]);

  return { open, setOpen };
}
