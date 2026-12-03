import Link from "next/link";
import { buttonClasses } from "@wizeworks/silicaui-react/server";

/** The panel every overview screen is built from: title, one link, content. */
export function OverviewCard({ title, href, linkLabel, children }: { title: string; href: string; linkLabel: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col rounded-box border border-base-300 p-5" aria-label={title}>
      <div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold">{title}</h2><Link href={href} className="inline-block shrink-0 py-1 text-sm font-medium hover:underline">{linkLabel}</Link></div>
      <div className="mt-4 flex flex-1 flex-col">{children}</div>
    </section>
  );
}

/** Designed empty state inside a card: what it is, why it is empty, one action. */
export function OverviewEmpty({ title, body, cta, href }: { title: string; body: string; cta: string; href: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center py-4 text-center">
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 max-w-65 text-sm leading-normal text-secondary">{body}</p>
      <Link href={href} className={`${buttonClasses({ color: "primary", size: "sm" })} mt-3`}>{cta}</Link>
    </div>
  );
}
