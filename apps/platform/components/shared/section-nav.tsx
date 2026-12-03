"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

export type SectionLink = { href: string; label: string; active: boolean };

const cls = (active: boolean) => `whitespace-nowrap rounded-field px-3 py-2 text-sm ${active ? "bg-base-200 font-semibold" : "text-secondary hover:bg-base-200"}`;

/** Side list on a wide screen; on a phone one select, so the open section is always in view. */
export function SectionNav({ label, items }: { label: string; items: SectionLink[] }) {
  const router = useRouter();
  const current = items.find((i) => i.active)?.href ?? items[0]?.href;
  return (
    <>
      <label className="flex flex-col gap-1.5 md:hidden">
        <span className="text-sm font-medium">Section</span>
        <select className="select w-full" aria-label={label} value={current} onChange={(e) => router.push(e.target.value)}>
          {items.map((i) => (<option key={i.href} value={i.href}>{i.label}</option>))}
        </select>
      </label>
      <nav aria-label={label} className="hidden flex-col gap-1 md:flex">
        {items.map((i) => (<Link key={i.href} href={i.href} aria-current={i.active ? "page" : undefined} className={cls(i.active)}>{i.label}</Link>))}
      </nav>
    </>
  );
}
