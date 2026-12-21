import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { db } from "@/db";
import { oauthClient } from "@/db/schema/auth";
import { auth } from "@/lib/auth";
import { requestOf } from "./query";

export type AppRequest = { clientId: string; appName: string; returnHost: string };

/** The app behind a signed query, or null when the link is forged, too old, or its app is gone. */
export async function appRequest(query: string): Promise<AppRequest | null> {
  const { secret } = await auth.$context;
  if (!(await verifyOAuthQueryParams(query, secret))) return null;
  const { clientId, returnHost } = requestOf(query);
  const [client] = await db.select({ name: oauthClient.name }).from(oauthClient).where(and(eq(oauthClient.clientId, clientId), sql`${oauthClient.disabled} is not true`));
  return client ? { clientId, appName: client.name?.trim() || "An app", returnHost } : null;
}

/** Answers the app's request. Returns the app's own address, where the browser goes next. */
export async function answerConsent(query: string, accept: boolean): Promise<string | null> {
  const res = (await auth.api.oauth2Consent({ headers: await headers(), body: { accept, oauth_query: query } })) as { url?: string; redirect_uri?: string };
  return res.url ?? res.redirect_uri ?? null;
}
