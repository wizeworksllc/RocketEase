import { notFound, redirect } from "next/navigation";
import { createUgcVideo } from "@/lib/actions/ugc";
import { workspacePath } from "@/lib/nav";

/** "Person talking" starts a new video and opens it. */
export default async function NewTalkingPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  const r = await createUgcVideo({ workspaceId });
  if (!r.ugcId) notFound();
  redirect(workspacePath(workspaceId, `create/make/talking/${r.ugcId}`));
}
