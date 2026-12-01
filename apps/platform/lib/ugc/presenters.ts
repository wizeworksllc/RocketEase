/*
 * Presenters in the database, and the gate in front of them.
 *
 * Workspace-scoped everywhere: a presenter id is a string on a jsonb spec, so
 * an unscoped read would let one tenant's ad speak with another tenant's
 * founder's face. Worker-safe (no server-only), because createMediaJob calls it.
 */
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { presenter, type Presenter } from "@/db/schema/ugc";
import type { UsageScope } from "@/lib/media/voice/policy";
import { presenterConsent } from "./rules";

export const loadPresenter = async (workspaceId: string, id: string): Promise<Presenter | null> => {
  const [row] = await db.select().from(presenter).where(and(eq(presenter.id, id), eq(presenter.workspaceId, workspaceId)));
  return row ?? null;
};

export const listPresenters = (workspaceId: string) =>
  db.select().from(presenter).where(eq(presenter.workspaceId, workspaceId)).orderBy(desc(presenter.createdAt));

/** The one call every presenter-using path makes. Missing and refused read the same. */
export async function checkPresenter(workspaceId: string, id: string, usage: UsageScope, now = new Date()): Promise<{ ok: true; presenter: Presenter } | { error: string }> {
  const row = await loadPresenter(workspaceId, id);
  if (!row) return { error: "That presenter isn't available in this workspace." };
  const decision = presenterConsent(row, usage, now);
  if (!decision.allowed) return { error: decision.message };
  return { ok: true, presenter: row };
}
