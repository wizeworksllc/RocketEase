/*
 * A found post's picture, copied into our storage. The network's link expires
 * (TikTok: "a TTL of 6 hours"), so the list and the Grid never show it directly.
 * A picture that cannot be fetched is simply missing; the tile draws its placeholder.
 */
import { putObject } from "@/lib/storage";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic" };

export async function copyCover(url: string | undefined, keyBase: string): Promise<string | null> {
  if (!url?.startsWith("https://")) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15_000), redirect: "follow" });
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    const ext = TYPES[type];
    if (!res.ok || !ext || Number(res.headers.get("content-length") ?? 0) > MAX_BYTES) return null;
    const body = Buffer.from(await res.arrayBuffer());
    if (body.byteLength > MAX_BYTES) return null;
    const key = `${keyBase}.${ext}`;
    await putObject(key, body, type);
    return key;
  } catch {
    return null;
  }
}

export const coverKeyBase = (ch: { organizationId: string; workspaceId: string; id: string }, remoteId: string) =>
  `org/${ch.organizationId}/ws/${ch.workspaceId}/outside/${ch.id}/${remoteId.replace(/[^A-Za-z0-9_-]/g, "_")}`;
