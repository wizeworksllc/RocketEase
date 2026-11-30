/*
 * Which build this tab runs, and the one signal that a newer one is live
 * (images/update-prompt.png). Client-safe: no server imports.
 */
import { unstable_isUnrecognizedActionError } from "next/navigation";

/** Baked in at build time from DEPLOYMENT_ID (the release sha). Empty in dev, which turns polling off. */
export const RELEASE = process.env.NEXT_PUBLIC_RELEASE || "";

/** "new": a newer build is live. "failed": the last action hit a build that no longer exists. */
export type UpdateKind = "new" | "failed";

/** A Server Action id or a JS chunk from a build the server no longer has. */
export function isStaleBuildError(e: unknown): boolean {
  if (unstable_isUnrecognizedActionError(e)) return true;
  if (!(e instanceof Error)) return false;
  return /failed to find server action|was not found on the server|ChunkLoadError|Loading chunk [\w-]+ failed|dynamically imported module/i.test(`${e.name} ${e.message}`);
}

/** The live release answered by /api/version, or null when it cannot be read (offline, dev, a pod mid-rollout). */
export function liveRelease(body: unknown): string | null {
  const r = (body as { release?: unknown } | null)?.release;
  return typeof r === "string" && r ? r : null;
}

/** `seq` changes on every signal, so a second failed action re-shows a card the user hid. */
export type UpdateSignal = { kind: UpdateKind; seq: number } | null;

let current: UpdateSignal = null;
const listeners = new Set<() => void>();

/** Show the card. "failed" outranks "new" (it says the last action did not run) and always re-signals. */
export function markUpdate(kind: UpdateKind) {
  if (kind === "new" && current) return;
  current = { kind, seq: (current?.seq ?? 0) + 1 };
  listeners.forEach((l) => l());
}

export const updateStore = {
  get: (): UpdateSignal => current,
  getServer: (): UpdateSignal => null,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
