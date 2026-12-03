import Link from "next/link";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import type { InboxScreenData } from "./types";
import { rowHref } from "./queue";

/**
 * The reading pane before a conversation is chosen. Opening one for the person
 * would mark it read unseen, so this names the one to open first instead.
 */
export function NextUp({ data }: { data: InboxScreenData }) {
  const rows = data.rows;
  const oldest = (list: typeof rows) => [...list].sort((a, b) => a.lastMessageAt.localeCompare(b.lastMessageAt))[0];
  const next = oldest(rows.filter((r) => r.overdue)) ?? oldest(rows.filter((r) => r.unread > 0)) ?? oldest(rows);
  if (!next) return <p className="text-sm text-secondary">Nothing to answer here. New messages show up in the list.</p>;
  const why = next.overdue ? "is past your response target" : next.unread > 0 ? "has waited longest for a reply" : "is the oldest in this list";
  return (
    <div className="flex max-w-90 flex-col items-center gap-3">
      <p className="text-base font-semibold">{rows.length === 1 ? "1 conversation" : `${rows.length} conversations`} in this list</p>
      <p className="text-sm text-secondary">{next.contact.name} {why}.</p>
      <Link href={rowHref(data, next.id)} className={buttonClasses({ color: "primary" })}>Open {next.contact.name.split(" ")[0]}&apos;s message</Link>
    </div>
  );
}
