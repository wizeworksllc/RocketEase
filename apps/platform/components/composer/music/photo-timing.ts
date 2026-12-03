/** "3 seconds", "2.6 seconds" — a length a person reads, not a float. */
export const formatSeconds = (s: number) => `${Number.isInteger(s) ? s : s.toFixed(1)} ${s === 1 ? "second" : "seconds"}`;
