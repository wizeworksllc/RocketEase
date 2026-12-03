import { DRAFT_SUPPORT } from "@rocketease/providers/client";
import { NetMark } from "@/components/library-screen";
import type { Channel } from "@/db/schema/connections";
import type { ContentItem, PostVariant } from "@/db/schema/content";
import { resolveVariant } from "@/lib/content";
import { formatInZone } from "@/lib/time";
import { sentAsDraft } from "@/lib/publishing/receipt-types";
import { PostStatusChip } from "@/components/posts/status-chip";
import { groupOf } from "@/lib/posts/groups";
import { formatWord } from "@/lib/format-word";

type Row = { v: PostVariant; ch: Channel };

/** Per-channel content and schedule. Delivery history lives in the publish receipts below. */
export function Destinations({ item, variants, tz }: { item: ContentItem; variants: Row[]; tz: string }) {
  return (
    <section className="rounded-box border border-base-300 p-5" aria-labelledby="dest-h">
      <h2 id="dest-h" className="text-base font-semibold">Destinations</h2>
      <ul className="mt-3 divide-y divide-base-300">
        {variants.map(({ v, ch }) => (<DestinationRow key={v.id} item={item} v={v} ch={ch} tz={tz} />))}
        {variants.length === 0 && <li className="py-3 text-sm text-secondary">No destinations selected yet.</li>}
      </ul>
    </section>
  );
}

function DestinationRow({ item, v, ch, tz }: { item: ContentItem; v: PostVariant; ch: Channel; tz: string }) {
  // A delivered draft is done on our side, but the owner still has to post it in the network's app.
  const asDraft = sentAsDraft(v);
  const r = resolveVariant(item, v);
  const blocking = v.validation?.issues.filter((i) => i.severity === "error") ?? [];
  return (
    <li className="flex flex-wrap items-start gap-3 py-3">
      <NetMark network={ch.network} size={20} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">{ch.name}</span>
          <PostStatusChip size="sm" status={v.status} group={groupOf(v.status)} sentToDrafts={asDraft} />
          <span className="text-xs text-secondary">{formatWord(v.format)}{v.scheduledAt ? ` · ${formatInZone(v.scheduledAt, tz)}` : ""}</span>
        </div>
        <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm text-secondary">{r.text || <em>No text</em>}</p>
        {v.remoteUrl && (<a href={v.remoteUrl} target="_blank" rel="noreferrer" className="mt-1 inline-block py-1 text-sm font-medium text-info hover:underline">View on {ch.network === "mock" ? "Demo network" : ch.network} ↗</a>)}
        {asDraft && DRAFT_SUPPORT[ch.network]?.draft && <p className="mt-1 text-xs text-secondary">Finish and post it from {(DRAFT_SUPPORT[ch.network] as { where: string }).where}.</p>}
        {blocking.length > 0 && v.status === "draft" && <p className="mt-1 text-xs text-error">{blocking[0].message}</p>}
      </div>
      <span className="text-xs text-secondary">{v.attempts > 0 ? `${v.attempts} attempt${v.attempts === 1 ? "" : "s"}` : ""}</span>
    </li>
  );
}
