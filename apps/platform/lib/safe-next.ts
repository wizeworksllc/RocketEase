/** A post-sign-in destination, only if it stays on this site ("/x", never "//host", "/\host" or "https://host"). */
export function safeNext(value: string | null | undefined, fallback = "/"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
