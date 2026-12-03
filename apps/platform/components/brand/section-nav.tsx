"use client";

import { usePathname } from "next/navigation";
import { BRAND_SECTIONS, BRAND_TOOLS, brandPath } from "@/lib/brand/sections";
import { SectionNav } from "@/components/shared/section-nav";

export function BrandSectionNav({ workspaceId }: { workspaceId: string }) {
  const pathname = usePathname();
  const overview = brandPath(workspaceId);
  const items = [{ href: overview, label: "Overview" }, ...[...BRAND_SECTIONS, ...BRAND_TOOLS].map((s) => ({ href: brandPath(workspaceId, s.slug), label: s.label }))];
  return <SectionNav label="Brand sections" items={items.map((i) => ({ ...i, active: pathname === i.href }))} />;
}
