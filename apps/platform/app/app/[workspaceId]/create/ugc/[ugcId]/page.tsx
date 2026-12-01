import { redirect } from "next/navigation";
import { workspacePath } from "@/lib/nav";

/** Old address of a talking video; it now lives under Make with AI. */
export default async function OldUgcPage({ params }: { params: Promise<{ workspaceId: string; ugcId: string }> }) {
  const { workspaceId, ugcId } = await params;
  redirect(workspacePath(workspaceId, `create/make/talking/${ugcId}`));
}
