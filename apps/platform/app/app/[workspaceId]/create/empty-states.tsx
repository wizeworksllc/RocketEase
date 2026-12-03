import { AppPage, PageEmpty, PageHeader } from "@/components/page-frame";
import { workspacePath } from "@/lib/nav";

export function NoCapability({ workspaceId }: { workspaceId: string }) {
  return (
    <AppPage>
      <PageHeader title="Create" />
      <PageEmpty title="You can't create posts in this workspace" description="Your role is read-only here. Ask an owner or admin for the Creator role or higher." primary={{ label: "Back to Home", href: workspacePath(workspaceId, "home") }} />
    </AppPage>
  );
}

/** `saved`: a draft is already waiting (from Make with AI), so say where it is. */
export function NoChannels({ workspaceId, saved }: { workspaceId: string; saved?: boolean }) {
  return (
    <AppPage>
      <PageHeader title="Create" description="Write once, adapt per channel, preview, and schedule." />
      <PageEmpty
        title={saved ? "Your draft is saved. Connect a channel to post it." : "Connect a channel to start publishing"}
        description={saved
          ? "Your media and text are in a draft in Content. Connect an account, then open the draft again to pick channels and a time."
          : "Create needs at least one connected social channel so it can validate and preview your post for that network."}
        primary={{ label: "Connect a channel", href: workspacePath(workspaceId, "accounts") }}
        secondary={saved ? { label: "See it in Content", href: workspacePath(workspaceId, "content") } : { label: "Back to calendar", href: workspacePath(workspaceId, "calendar") }}
      />
    </AppPage>
  );
}
