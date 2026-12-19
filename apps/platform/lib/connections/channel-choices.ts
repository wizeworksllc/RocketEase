import "server-only";
import { db } from "@/db";
import { getAdapter, isProviderKey, loadCredential } from "@/lib/providers";
import type { SelectableChannel } from "@/components/channel-select-form";

/** The accounts a fresh connection offers, for the in-app and the onboarding "Choose accounts" pages. */
export async function channelChoices(workspaceId: string, connectionId: string) {
  const conn = await db.query.providerConnection.findFirst({ where: (c, { and, eq }) => and(eq(c.id, connectionId), eq(c.workspaceId, workspaceId)) });
  if (!conn || !isProviderKey(conn.provider)) return null;
  const adapter = getAdapter(conn.provider);
  let available: Awaited<ReturnType<typeof adapter.listChannels>> = [];
  let error: string | null = null;
  try {
    available = await adapter.listChannels(await loadCredential(conn));
  } catch (e) {
    error = e instanceof Error ? e.message : "Could not load accounts";
  }
  const already = await db.query.channel.findMany({ where: (c, { and, eq }) => and(eq(c.connectionId, conn.id), eq(c.workspaceId, workspaceId)) });
  const alreadyKeys = new Set(already.filter((c) => c.status !== "disconnected").map((c) => `${c.kind}:${c.remoteId}`));
  const channels: SelectableChannel[] = available.map((c) => ({
    key: `${c.kind}:${c.remoteId}`,
    network: c.network,
    kind: c.kind,
    name: c.name,
    handle: c.handle ?? null,
    avatarUrl: c.avatarUrl ?? null,
    publishable: c.capabilities.formats.length > 0,
    reason: c.capabilities.reasons?.formats ?? null,
    formats: c.capabilities.formats,
    inbox: c.capabilities.inbox.comments || c.capabilities.inbox.messages,
    already: alreadyKeys.has(`${c.kind}:${c.remoteId}`),
  }));
  return { connectionId: conn.id, providerName: adapter.displayName, signedInAs: conn.providerUserName ?? conn.providerUserId, error, channels };
}

/** A same-site path only: never an absolute or protocol-relative address. */
export const safeNext = (next?: string) => (next && next.startsWith("/") && !next.startsWith("//") ? next : null);
