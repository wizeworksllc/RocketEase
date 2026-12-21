"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { API_SCOPE_KEYS } from "@/lib/api/scopes";
import { audit } from "@/lib/audit";
import { auth } from "@/lib/auth";
import { capabilitiesOf } from "@/lib/authz";
import { answerConsent, appRequest } from "@/lib/oauth/consent";
import { db } from "@/db";
import { createGrant, endGrants, replaceOlderGrants } from "@/lib/oauth/grants";
import { listUserWorkspaces, type WorkspaceSummary } from "@/lib/session";

export type AnswerState = { error?: string; url?: string };

const EXPIRED = "This request is too old. Go back to the app and connect again.";
const schema = z.object({ query: z.string().min(1).max(8000), allWorkspaces: z.boolean(), workspaceIds: z.array(z.string()).max(500), scopes: z.array(z.string()).max(20) });

/** The session as the database has it now: a cached cookie could outlive a sign-out. */
const liveSession = async () => auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } });

async function auditConnect(userId: string, picked: WorkspaceSummary[], grantId: string, after: Record<string, unknown>) {
  await Promise.all(picked.map((w) => audit({ action: "app.connect", actorUserId: userId, organizationId: w.organizationId, workspaceId: w.id, targetType: "oauth_grant", targetId: grantId, summary: { after } })));
}

async function finish(query: string, accept: boolean): Promise<AnswerState> {
  try {
    const url = await answerConsent(query, accept);
    return url ? { url } : { error: EXPIRED };
  } catch (e) {
    console.error("[connect-app] consent failed", e instanceof Error ? e.message : e);
    return { error: EXPIRED };
  }
}

/** The person allows an AI app: saves what it may do, then gives consent. */
export async function allowApp(input: z.infer<typeof schema>): Promise<AnswerState> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "Something in this request is not right. Connect the app again." };
  const { query, allWorkspaces, workspaceIds } = parsed.data;
  const session = await liveSession();
  if (!session) return { error: "You are signed out. Sign in and connect the app again." };
  const app = await appRequest(query);
  if (!app) return { error: EXPIRED };

  const mine = await listUserWorkspaces(session.user.id);
  const picked = allWorkspaces ? mine : mine.filter((w) => workspaceIds.includes(w.id));
  if (!picked.length || (!allWorkspaces && picked.length !== new Set(workspaceIds).size)) return { error: "Pick at least one of your workspaces." };
  const held = new Set<string>(picked.flatMap((w) => capabilitiesOf({ role: w.role, grants: w.grants })));
  const scopes = parsed.data.scopes.filter((s) => (API_SCOPE_KEYS as string[]).includes(s) && held.has(s));
  if (!scopes.length) return { error: "Tick at least one thing the app may do." };

  const grantId = await createGrant({ userId: session.user.id, clientId: app.clientId, sessionId: session.session.id, allWorkspaces, workspaceIds: picked.map((w) => w.id), scopes });
  const done = await finish(query, true);
  if (!done.url) {
    await endGrants(db, [grantId]);
    return done;
  }
  await replaceOlderGrants(session.user.id, app.clientId, grantId);
  await auditConnect(session.user.id, picked, grantId, { app: app.appName, returnHost: app.returnHost, scopes, allWorkspaces });
  return done;
}

/** The person says no. The app is told, so it does not wait. */
export async function denyApp(input: { query: string }): Promise<AnswerState> {
  const session = await liveSession();
  if (!session) return { error: "You are signed out. You can close this page." };
  return finish(String(input.query).slice(0, 8000), false);
}
