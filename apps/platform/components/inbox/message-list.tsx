"use client";

import { Fragment, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckIcon } from "@rocketease/ui/icons";
import { Avatar, Button } from "@wizeworks/silicaui-react";
import type { ConversationDetailData, MessageRow } from "@/lib/engagement/detail";
import { deleteInstagramMessage, retryReply, sendDraftReply } from "@/lib/actions/inbox";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { ModerateButtons, ModerationLine } from "./moderation";
import { DELIVERY_LABEL } from "./types";
import { initials } from "@/lib/initials";

function Attachment({ a }: { a: MessageRow["attachments"][number] }) {
  const size = a.sizeBytes ? ` • ${(a.sizeBytes / 1_048_576).toFixed(1)} MB` : "";
  return (
    <a href={a.url} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-2 rounded-field border border-base-300 bg-base-100 px-3 py-2 text-sm hover:bg-base-200">
      <span className="rounded bg-base-200 px-1.5 text-xs font-semibold uppercase">{a.mimeType.split("/")[1]?.slice(0, 4) ?? "file"}</span>
      <span className="min-w-0 flex-1 truncate">{a.name ?? a.url}</span>
      <span className="text-xs text-secondary">{size}</span>
    </a>
  );
}

/** Review rating: stars AND a number, never colour alone (design.md status rule). */
function Rating({ value }: { value: number }) {
  const stars = Math.max(0, Math.min(5, Math.round(value)));
  return (
    <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
      <span aria-hidden="true">{"★".repeat(stars)}{"☆".repeat(5 - stars)}</span>
      <span aria-hidden="true">{stars}/5</span>
      <span className="sr-only">Rated {stars} out of 5</span>
    </p>
  );
}

function Bubble({ m, d, workspaceId, canHandle }: { m: MessageRow; d: ConversationDetailData; workspaceId: string; canHandle: boolean }) {
  const { run, pending } = useActionFeedback();
  if (m.removal) return (
    <li className="py-1 text-center text-xs italic text-secondary">
      {m.removal === "unsent" ? "Message unsent on Instagram" : "Message deleted from this workspace"} · {m.at}
    </li>
  );
  const out = m.direction === "outbound";
  return (
    <li className={`flex items-end gap-2 ${out ? "flex-row-reverse" : ""}`}>
      <Avatar size="xs" color="neutral" alt="" src={out ? undefined : (d.contact.avatarUrl ?? undefined)}>{initials(out ? (m.by ?? "You") : d.contact.name)}</Avatar>
      <div className={`max-w-5/6 rounded-box px-4 py-3 ${out ? "bg-base-200" : "border border-base-300"}`}>
        {m.rating != null && <Rating value={m.rating} />}
        {m.body ? <p className={`whitespace-pre-wrap text-sm leading-relaxed ${m.moderation?.remote === "hidden" ? "text-secondary" : ""}`}>{m.body}</p> : m.rating != null && <p className="text-sm italic text-secondary">No comment left with this rating.</p>}
        {m.attachments.map((a) => (<Attachment key={a.url} a={a} />))}
        {m.moderation && <ModerationLine m={m.moderation} messageId={m.id} workspaceId={workspaceId} canHandle={canHandle} />}
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-xs text-secondary">
          <span>{m.at}</span>
          {out && <span>· Sent by {m.by ?? "you"}</span>}
          {out && m.state !== "sent" && <span className={m.state === "failed" ? "font-medium text-error" : ""}>· {m.state === "queued" && m.error ? `Waiting — ${m.error}` : (DELIVERY_LABEL[m.state] ?? m.state)}{m.state === "failed" && m.error ? ` — ${m.error}` : ""}</span>}
          {out && m.state === "sent" && <span className="flex items-center gap-1 text-success"><CheckIcon size={12} />Sent</span>}
          {out && m.state === "failed" && <Button size="sm" variant="ghost" color="neutral" loading={pending} onClick={() => run(() => retryReply(workspaceId, m.id))}>Retry</Button>}
          {out && m.state === "draft" && <Button size="sm" variant="outline" color="neutral" loading={pending} onClick={() => run(() => sendDraftReply(workspaceId, m.id))}>Send</Button>}
          {canHandle && m.canDelete && <Button size="sm" variant="ghost" color="error" loading={pending}
            onClick={() => {
              if (window.confirm("Delete this message and its attachments for everyone in this workspace? This cannot be undone. The conversation on Instagram will stay unchanged.")) {
                run(() => deleteInstagramMessage(workspaceId, m.id));
              }
            }}>Delete from workspace</Button>}
          {!out && canHandle && !m.moderation && <ModerateButtons messageId={m.id} workspaceId={workspaceId} />}
        </div>
      </div>
    </li>
  );
}

const IN_FLIGHT = new Set(["queued", "sending", "ambiguous"]);

/** The worker delivers replies; while one is on its way, re-read every 3 s (for up to 2 min) so "Sending…" turns into "Sent" without a reload. */
function useRefreshWhileSending(sending: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!sending) return;
    let n = 0;
    const t = setInterval(() => { if (++n > 40) clearInterval(t); router.refresh(); }, 3000);
    return () => clearInterval(t);
  }, [sending, router]);
}

export function MessageList({ d, workspaceId, canHandle }: { d: ConversationDetailData; workspaceId: string; canHandle: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (d.kind !== "message" || d.channel.network !== "instagram") return;
    const refresh = () => { if (!document.hidden) router.refresh(); };
    const timer = setInterval(refresh, 12000);
    document.addEventListener("visibilitychange", refresh);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [router, d.kind, d.channel.network]);
  useRefreshWhileSending(d.messages.some((m) => m.direction === "outbound" && IN_FLIGHT.has(m.state)));
  let lastDay = "";
  return (
    <ol className="flex flex-col gap-3 px-4 py-4">
      {d.messages.map((m) => {
        const divider = m.dayKey !== lastDay ? m.dayKey : null;
        lastDay = m.dayKey;
        return (
          <Fragment key={m.id}>
            {divider && <li className="my-1 flex items-center gap-3 text-xs text-secondary" aria-hidden="true"><span className="h-px flex-1 bg-base-300" />{divider}<span className="h-px flex-1 bg-base-300" /></li>}
            <Bubble m={m} d={d} workspaceId={workspaceId} canHandle={canHandle} />
          </Fragment>
        );
      })}
      {d.messages.length === 0 && <li className="text-center text-sm text-secondary">No messages yet.</li>}
    </ol>
  );
}
