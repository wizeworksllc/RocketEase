import { redirect } from "next/navigation";
import { workspacePath } from "@/lib/nav";

/** Old address of the presenters page; it is now Make with AI › Faces. */
export default async function OldPresentersPage({ params }: { params: Promise<{ workspaceId: string }> }) {
  const { workspaceId } = await params;
  redirect(workspacePath(workspaceId, "create/make/faces"));
}
