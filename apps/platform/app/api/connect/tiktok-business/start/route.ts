import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/db";
import { AuthorizationError } from "@/lib/authz";
import { absoluteUrl } from "@/lib/app-url";
import { audit } from "@/lib/audit";
import { createOAuthState } from "@/lib/connections";
import { workspacePath } from "@/lib/nav";
import { providers } from "@/lib/providers";
import { requireCapability } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Start the TikTok Business sign-in for a TikTok account that is already connected
 * (lib/connections/linked.ts). Only channels.manage. 404 until the Business app is configured.
 */
export async function GET(req: NextRequest) {
  const workspaceId = req.nextUrl.searchParams.get("workspaceId") ?? "";
  const connectionId = req.nextUrl.searchParams.get("connection") ?? "";
  const signIn = providers().get("tiktok")?.linkedSignIn;
  if (!signIn) return NextResponse.json({ error: "TikTok Business is not configured" }, { status: 404 });
  const accounts = workspacePath(workspaceId, "accounts");

  try {
    const ctx = await requireCapability(workspaceId, "channels.manage");
    const conn = await db.query.providerConnection.findFirst({ where: (c, { eq }) => eq(c.id, connectionId) });
    if (!conn || conn.workspaceId !== workspaceId || conn.provider !== "tiktok") return NextResponse.redirect(absoluteUrl(`${accounts}?error=reconnect_mismatch`));
    const state = await createOAuthState({ provider: "tiktok", userId: ctx.session.user.id, organizationId: ctx.workspace.organizationId, workspaceId, reconnectConnectionId: conn.id, redirectTo: accounts });
    await audit({ action: "connection.start", actorUserId: ctx.session.user.id, organizationId: ctx.workspace.organizationId, workspaceId, targetType: "provider_connection", targetId: conn.id, summary: { note: "tiktok-business" } });
    return NextResponse.redirect(signIn.authorizationUrl(state));
  } catch (e) {
    if (e instanceof AuthorizationError) return NextResponse.redirect(absoluteUrl(`${accounts}?error=forbidden`));
    throw e;
  }
}
