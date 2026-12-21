/** How long an "opened" time stays good enough for the workspace switcher. */
const FRESH_MS = 60_000;

type Opened = { lastOpenedAt: Date | null };

/** True when this visit changes the switcher's order, or the recorded time is over a minute old. */
export function needsOpenedStamp(current: Opened, all: readonly Opened[], now: number): boolean {
  const at = current.lastOpenedAt?.getTime();
  if (at === undefined || now - at >= FRESH_MS) return true;
  return all.some((w) => (w.lastOpenedAt?.getTime() ?? 0) > at);
}
