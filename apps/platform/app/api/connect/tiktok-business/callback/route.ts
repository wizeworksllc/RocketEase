import { NextResponse, type NextRequest } from "next/server";
import { ProviderError } from "@rocketease/providers";
import { absoluteUrl } from "@/lib/app-url";
import { audit } from "@/lib/audit";
import { consumeOAuthState } from "@/lib/connections";
import { attachLinkedGrant } from "@/lib/connections/linked";
import { log } from "@/lib/log";
import { workspacePath } from "@/lib/nav";
import { providers } from "@/lib/providers";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * TikTok sends the person back here with `auth_code` (valid 10 minutes, single use). The address
 * registered at TikTok ends with "/"; Next.js answers it at this path.
 * Docs: business-api.tiktok.com/portal/docs/accounts-api-authorization/v1.3
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const session = await requireUser();
  const st = await consumeOAuthState(q.get("state") ?? "", session.user.id);
  if (!st || st.provider !== "tiktok" || !st.reconnectConnectionId) return NextResponse.redirect(absoluteUrl("/?error=oauth_state"));
  const back = (query: string) => NextResponse.redirect(absoluteUrl(`${st.redirectTo ?? workspacePath(st.workspaceId, "accounts")}?${query}`));
  const who = { actorUserId: session.user.id, organizationId: st.organizationId, workspaceId: st.workspaceId, targetType: "provider_connection", targetId: st.reconnectConnectionId };

  if (q.get("error")) {
    await audit({ action: "connection.cancelled", ...who, summary: { note: `tiktok-business: ${q.get("error_description") ?? q.get("error")}` }, result: "denied" });
    return back("error=cancelled");
  }
  const code = q.get("auth_code") ?? q.get("code");
  const signIn = providers().get("tiktok")?.linkedSignIn;
  if (!code || !signIn) return back(`error=${code ? "exchange_failed" : "missing_code"}`);

  try {
    const grant = await signIn.exchangeCode(code);
    const r = await attachLinkedGrant({ connectionId: st.reconnectConnectionId, workspaceId: st.workspaceId, grant, identity: await signIn.identity(grant) });
    if ("error" in r) {
      await audit({ action: "connection.failed", ...who, result: "error", summary: { note: `tiktok-business: ${r.error}` } });
      return back(`error=${r.error}`);
    }
    await audit({ action: "connection.authorized", ...who, summary: { after: { provider: "tiktok-business", scopes: grant.scopes, channels: r.channelIds } } });
    return back("linked=tiktok");
  } catch (err) {
    log.error("tiktok business callback failed", { err });
    const msg = err instanceof ProviderError ? err.category : "exchange_failed";
    await audit({ action: "connection.failed", ...who, result: "error", summary: { note: `tiktok-business: ${msg}` } });
    return back(`error=${msg}`);
  }
}
