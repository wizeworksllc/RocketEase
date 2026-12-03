import Link from "next/link";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { workspacePath } from "@/lib/nav";

/** No request has ever been made here: say what Approvals is for and how a request starts. */
export function ApprovalsEmpty({ workspaceId }: { workspaceId: string }) {
  return (
    <section className="mt-6 flex flex-col items-center rounded-box border border-base-300 px-6 py-12 text-center" aria-label="Approval requests">
      <h2 className="text-lg font-semibold">No approval requests yet</h2>
      <p className="mt-1.5 max-w-115 text-sm text-secondary">
        When someone should check a post before it goes out, pick <strong className="text-base-content">Request approval</strong> in Create. Their review shows up here.
      </p>
      <Link href={workspacePath(workspaceId, "create")} className={`${buttonClasses({ variant: "outline", color: "neutral" })} mt-4`}>Create post</Link>
    </section>
  );
}
