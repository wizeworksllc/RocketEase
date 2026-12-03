"use client";

import { TABS, type InboxScreenData, type Nav } from "./types";

/** The mockup's four tabs; the rest sit in "More" so none is cut off in a 24rem column. */
const MAIN = new Set(["all", "unread", "mentions", "dms"]);
const tabCls = (on: boolean) => `flex items-center gap-1.5 whitespace-nowrap border-b-2 px-1 py-2.5 text-sm ${on ? "border-base-content font-semibold" : "border-transparent text-secondary hover:text-base-content"}`;

function Count({ n }: { n: number }) {
  return n > 0 ? <span className="rounded-full bg-base-content px-1.5 text-xs font-semibold text-base-100">{n}</span> : null;
}

export function QueueTabs({ data, nav }: { data: InboxScreenData; nav: Nav }) {
  const f = data.filters;
  const more = TABS.filter((t) => !MAIN.has(t.key));
  const inMore = more.find((t) => t.key === f.tab);
  const go = (key: string) => nav({ tab: key === "all" ? null : key });
  return (
    <div className="flex items-center gap-x-4" role="tablist">
      {TABS.filter((t) => MAIN.has(t.key)).map((t) => (
        <button key={t.key} type="button" role="tab" aria-selected={f.tab === t.key} onClick={() => go(t.key)} className={tabCls(f.tab === t.key)}>
          {t.label}{t.key === "unread" && <Count n={data.counts.unread} />}
        </button>
      ))}
      <label className={`${tabCls(Boolean(inMore))} relative cursor-pointer`}>
        <span>{inMore?.label ?? "More"} ▾</span>
        {!inMore && <Count n={data.counts.flagged} />}
        <select value={inMore?.key ?? ""} onChange={(e) => e.target.value && go(e.target.value)} aria-label="More conversation types" className="absolute inset-0 cursor-pointer opacity-0">
          <option value="" disabled>More</option>
          {more.map((t) => <option key={t.key} value={t.key}>{t.label}{data.counts[t.key] ? ` (${data.counts[t.key]})` : ""}</option>)}
        </select>
      </label>
    </div>
  );
}
