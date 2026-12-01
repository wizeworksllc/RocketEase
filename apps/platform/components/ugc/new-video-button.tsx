"use client";

import { Button } from "@wizeworks/silicaui-react";
import { createUgcVideo } from "@/lib/actions/ugc";
import { useActionFeedback } from "@/lib/use-action-feedback";

/** Makes an empty video and opens it. */
export function NewVideoButton({ workspaceId, primary = true }: { workspaceId: string; primary?: boolean }) {
  const { run, pending, router } = useActionFeedback();
  const go = () => run(() => createUgcVideo({ workspaceId }), (r) => { if (r.ugcId) router.push(`/app/${workspaceId}/create/ugc/${r.ugcId}`); });
  return <Button color={primary ? "primary" : "neutral"} variant={primary ? undefined : "outline"} onClick={go} disabled={pending}>New video</Button>;
}
