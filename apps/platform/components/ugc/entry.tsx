import Link from "next/link";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { hasFeature } from "@/lib/features";

/** Slim strip above the composer, for organizations in the media beta. Absent otherwise. */
export async function UgcStrip({ workspaceId, organizationId }: { workspaceId: string; organizationId: string }) {
  if (!(await hasFeature(organizationId, "media.generation"))) return null;
  return (
    <div className="mx-auto w-full max-w-360 px-6 pt-3 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-box border border-base-300 px-4 py-2.5">
        <p className="text-sm text-secondary">Make a UGC video: a presenter says your script, with screenshots from your library.</p>
        <Link href={`/app/${workspaceId}/create/ugc`} className={buttonClasses({ color: "neutral", variant: "outline", size: "sm" })}>UGC videos</Link>
      </div>
    </div>
  );
}
