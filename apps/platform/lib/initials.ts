/** First and last initial ("Sarah Patterson" → SP); one word gives its first two letters. Brackets and symbols are skipped. */
export function initials(name: string): string {
  const w = name.split(/\s+/).map((x) => x.replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);
  if (!w.length) return "?";
  return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : w[0].slice(0, 2)).toUpperCase();
}
