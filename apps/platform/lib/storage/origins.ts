/*
 * The origins a browser reaches storage on: presigned uploads (connect-src) and
 * media playback (media-src). Mirrors how azure.ts and s3.ts build their URLs.
 * Edge-safe: middleware reads it, so it imports nothing.
 */
type Env = Record<string, string | undefined>;

const originOf = (url: string | undefined) => {
  try {
    return url ? new URL(url) : null;
  } catch {
    return null;
  }
};

export function storageOrigins(env: Env = process.env): string[] {
  if (env.STORAGE_DRIVER === "azure") return env.AZURE_STORAGE_ACCOUNT ? [`https://${env.AZURE_STORAGE_ACCOUNT}.blob.core.windows.net`] : [];
  const u = originOf(env.STORAGE_PUBLIC_ENDPOINT || env.STORAGE_ENDPOINT);
  if (!u) return [];
  // Without path style, the bucket is a subdomain of the endpoint.
  if (env.STORAGE_FORCE_PATH_STYLE !== "1" && env.STORAGE_BUCKET) return [`${u.protocol}//${env.STORAGE_BUCKET}.${u.host}`, u.origin];
  return [u.origin];
}
