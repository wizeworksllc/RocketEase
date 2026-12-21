import { and, desc, eq, gt, inArray, isNull, lt, ne, notExists, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { oauthAccessToken, oauthClient, oauthConsent, oauthRefreshToken } from "@/db/schema/auth";
import { oauthGrant, type OAuthGrant } from "@/db/schema/oauth";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Queryable = typeof db | Tx;

/** How long a choice on the consent page waits for its consent. */
const PENDING_MS = 10 * 60_000;
const USED_EVERY_MS = 60_000;

export type GrantChoice = { userId: string; clientId: string; sessionId: string; allWorkspaces: boolean; workspaceIds: string[]; scopes: string[] };

/** A new grant from the consent page. It opens nothing until its consent is saved. */
export async function createGrant(choice: GrantChoice): Promise<string> {
  const [row] = await db.insert(oauthGrant).values({ ...choice, workspaceIds: choice.allWorkspaces ? [] : choice.workspaceIds }).returning({ id: oauthGrant.id });
  return row.id;
}

/** Once the new grant has its consent, the person's older grants to this app end: it holds only the newest. */
export async function replaceOlderGrants(userId: string, clientId: string, keepId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const old = await tx.select({ id: oauthGrant.id }).from(oauthGrant).where(and(eq(oauthGrant.userId, userId), eq(oauthGrant.clientId, clientId), ne(oauthGrant.id, keepId), isNull(oauthGrant.revokedAt)));
    await endGrants(tx, old.map((g) => g.id));
  });
}

/** The grant this session just chose, for Better Auth to tie the consent and tokens to. */
export async function pendingGrantId(sessionId: string): Promise<string | undefined> {
  const [row] = await db
    .select({ id: oauthGrant.id })
    .from(oauthGrant)
    .where(and(eq(oauthGrant.sessionId, sessionId), gt(oauthGrant.createdAt, new Date(Date.now() - PENDING_MS)), isNull(oauthGrant.revokedAt)))
    .orderBy(desc(oauthGrant.createdAt))
    .limit(1);
  return row?.id;
}

/** An open grant with its app's name. Marks it used, at most once a minute. */
export async function openGrant(id: string): Promise<(OAuthGrant & { appName: string }) | null> {
  const [row] = await db
    .select({ g: oauthGrant, name: oauthClient.name })
    .from(oauthGrant)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthGrant.clientId))
    .where(and(eq(oauthGrant.id, id), isNull(oauthGrant.revokedAt), sql`${oauthClient.disabled} is not true`));
  if (!row) return null;
  if (!row.g.lastUsedAt || Date.now() - row.g.lastUsedAt.getTime() > USED_EVERY_MS) {
    await db.update(oauthGrant).set({ lastUsedAt: new Date() }).where(eq(oauthGrant.id, id));
  }
  return { ...row.g, appName: row.name ?? "An app" };
}

/** Ends grants with their tokens AND consent: a consent left behind would approve by itself next time. */
export async function endGrants(q: Queryable, ids: string[]): Promise<void> {
  if (!ids.length) return;
  await q.update(oauthGrant).set({ revokedAt: new Date() }).where(and(inArray(oauthGrant.id, ids), isNull(oauthGrant.revokedAt)));
  await q.delete(oauthAccessToken).where(inArray(oauthAccessToken.referenceId, ids));
  await q.delete(oauthRefreshToken).where(inArray(oauthRefreshToken.referenceId, ids));
  await q.delete(oauthConsent).where(inArray(oauthConsent.referenceId, ids));
}

/** Takes one workspace out of a grant. An app left with no workspace is ended. */
export async function removeWorkspace(grantId: string, workspaceId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const [g] = await tx.select().from(oauthGrant).where(and(eq(oauthGrant.id, grantId), isNull(oauthGrant.revokedAt))).for("update");
    if (!g) return;
    if (g.allWorkspaces) {
      await tx.update(oauthGrant).set({ excludedWorkspaceIds: [...new Set([...g.excludedWorkspaceIds, workspaceId])] }).where(eq(oauthGrant.id, grantId));
      return;
    }
    const left = g.workspaceIds.filter((w) => w !== workspaceId);
    if (!left.length) return endGrants(tx, [grantId]);
    await tx.update(oauthGrant).set({ workspaceIds: left }).where(eq(oauthGrant.id, grantId));
  });
}

/** After a password reset, no app the person connected keeps its access. */
export async function endGrantsOfUser(userId: string): Promise<void> {
  await db.transaction(async (tx) => {
    const open = await tx.select({ id: oauthGrant.id }).from(oauthGrant).where(and(eq(oauthGrant.userId, userId), isNull(oauthGrant.revokedAt)));
    await endGrants(tx, open.map((g) => g.id));
    await tx.delete(oauthAccessToken).where(eq(oauthAccessToken.userId, userId));
    await tx.delete(oauthRefreshToken).where(eq(oauthRefreshToken.userId, userId));
    await tx.delete(oauthConsent).where(eq(oauthConsent.userId, userId));
  });
}

/** Registration is open to the internet: apps nobody connected within a week are removed. */
export async function pruneOAuthClients(): Promise<void> {
  const cutoff = new Date(Date.now() - 7 * 24 * 3_600_000);
  const consented = db.select({ one: sql`1` }).from(oauthConsent).where(eq(oauthConsent.referenceId, oauthGrant.id));
  await db.delete(oauthGrant).where(and(lt(oauthGrant.createdAt, cutoff), isNull(oauthGrant.revokedAt), notExists(consented)));
  const granted = db.select({ one: sql`1` }).from(oauthGrant).where(eq(oauthGrant.clientId, oauthClient.clientId));
  await db.delete(oauthClient).where(and(or(isNull(oauthClient.createdAt), lt(oauthClient.createdAt, cutoff)), notExists(granted)));
}
