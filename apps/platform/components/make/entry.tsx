/*
 * The one door to "Make with AI", wherever a person might want media:
 * above Create post, on Home, and in the library. Absent when nothing can
 * be made here.
 */
import Link from "next/link";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { makeKinds } from "@/lib/make/kinds";
import { workspacePath } from "@/lib/nav";

const href = (workspaceId: string) => workspacePath(workspaceId, "create/make");

/** Slim strip above the composer. */
export async function MakeStrip({ workspaceId, organizationId }: { workspaceId: string; organizationId: string }) {
  const kinds = await makeKinds(organizationId);
  if (kinds.length === 0) return null;
  const what = kinds.includes("talking") ? "a picture, a clip, or a person talking to camera" : kinds.includes("video") ? "a picture or a clip" : "a picture";
  return (
    <div className="mx-auto w-full max-w-360 px-6 pt-5 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-box border border-base-300 px-4 py-2.5">
        <p className="text-sm text-secondary">Need media for this post? Make {what} with AI, then use it here.</p>
        <Link href={href(workspaceId)} className={buttonClasses({ color: "neutral", variant: "outline", size: "sm" })}>Make with AI</Link>
      </div>
    </div>
  );
}

/** A plain button, for Home's header and the library. */
export async function MakeLink({ workspaceId, organizationId, size }: { workspaceId: string; organizationId: string; size?: "sm" }) {
  if ((await makeKinds(organizationId)).length === 0) return null;
  return <Link href={href(workspaceId)} className={buttonClasses({ color: "neutral", variant: "outline", size })}>Make with AI</Link>;
}
