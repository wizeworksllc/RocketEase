import Link from "next/link";
import { and, desc, eq, gte, isNull } from "drizzle-orm";
import { db } from "@/db";
import { approvalRequest } from "@/db/schema/approvals";
import { latestReviewNotes } from "@/lib/approvals/notes";
import { contentItem } from "@/db/schema/content";
import { canDecide, type Principal } from "@/lib/approvals/rules";
import { workspacePath } from "@/lib/nav";
import { formatInZone } from "@/lib/time";

type Row = { key: string; href: string; title: string; detail: string };

/** Requests this person can decide that are not yet overdue (overdue ones sit in Needs attention). */
async function toReview(workspaceId: string, me: Principal, tz: string): Promise<Row[]> {
  const rows = await db
    .select({ r: approvalRequest, title: contentItem.title })
    .from(approvalRequest)
    .innerJoin(contentItem, eq(contentItem.id, approvalRequest.contentItemId))
    .where(and(eq(approvalRequest.workspaceId, workspaceId), eq(approvalRequest.state, "pending"), gte(approvalRequest.dueAt, new Date()), isNull(contentItem.deletedAt)))
    .orderBy(approvalRequest.dueAt);
  return rows
    .filter(({ r }) => canDecide(me, r).ok)
    .slice(0, 5)
    .map(({ r, title }) => ({ key: r.id, href: workspacePath(workspaceId, `approvals?request=${r.id}`), title, detail: r.dueAt ? `Review by ${formatInZone(r.dueAt, tz, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}` : "Waiting for review" }));
}

/** This person's own posts a reviewer sent back, with the reviewer's words. */
async function sentBack(workspaceId: string, userId: string): Promise<Row[]> {
  const items = await db
    .select({ id: contentItem.id, title: contentItem.title })
    .from(contentItem)
    .where(and(eq(contentItem.workspaceId, workspaceId), eq(contentItem.createdByUserId, userId), eq(contentItem.approvalState, "changes_requested"), isNull(contentItem.deletedAt)))
    .orderBy(desc(contentItem.updatedAt))
    .limit(5);
  if (!items.length) return [];
  const latest = await latestReviewNotes(items.map((i) => i.id));
  return items.map((i) => ({ key: i.id, href: workspacePath(workspaceId, `create?item=${i.id}`), title: i.title, detail: latest.get(i.id) ? `“${latest.get(i.id)}”` : "Sent back for changes" }));
}

function List({ heading, rows }: { heading: string; rows: Row[] }) {
  if (!rows.length) return null;
  return (
    <div className="min-w-0">
      <h3 className="text-sm font-semibold">{heading}</h3>
      <ul className="mt-1 flex flex-col">
        {rows.map((r) => (<li key={r.key}><Link href={r.href} className="flex min-w-0 flex-col py-1.5 text-sm hover:underline sm:flex-row sm:gap-2"><span className="truncate font-medium">{r.title}</span><span className="min-w-0 truncate text-secondary">{r.detail}</span></Link></li>))}
      </ul>
    </div>
  );
}

/** "Waiting on you": the reviews you owe and the posts you need to fix. Renders nothing when both are empty. */
export async function WaitingOnYou({ workspaceId, me, tz }: { workspaceId: string; me: Principal; tz: string }) {
  const [review, fix] = await Promise.all([toReview(workspaceId, me, tz), sentBack(workspaceId, me.userId)]);
  if (!review.length && !fix.length) return null;
  return (
    <section className="mt-5 grid grid-cols-1 gap-4 rounded-box border border-base-300 p-5 md:grid-cols-2" aria-label="Waiting on you">
      <List heading={`To review (${review.length})`} rows={review} />
      <List heading={`Sent back to you (${fix.length})`} rows={fix} />
    </section>
  );
}
