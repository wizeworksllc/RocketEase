/** One readable line per audit summary: ids hidden, dates and devices in words. */
type Summary = { before?: unknown; after?: unknown; note?: string } | null;

const HIDDEN = /(Id|^surface)$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;

/** The device a share link was opened on; the full user-agent string reads as noise. */
export function deviceOf(ua: string): string {
  if (/iPhone|iPad/.test(ua)) return "iPhone or iPad";
  if (/Android/.test(ua)) return "Android";
  if (/Mac OS X|Macintosh/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Windows";
  if (/Linux/.test(ua)) return "Linux";
  return "a browser";
}

const words = (key: string) => key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase();

function value(key: string, v: unknown): string {
  if (typeof v === "boolean") return v ? "yes" : "no";
  const s = String(v);
  if (key === "userAgent") return deviceOf(s);
  if (ISO.test(s)) return new Date(s).toLocaleString("en-US", { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" }) + " UTC";
  return s.replace(/_/g, " ");
}

function pairs(obj: unknown): string | null {
  if (!obj || typeof obj !== "object") return null;
  const parts = Object.entries(obj as Record<string, unknown>)
    .filter(([k, v]) => v !== null && v !== undefined && typeof v !== "object" && !HIDDEN.test(k))
    .slice(0, 4)
    .map(([k, v]) => (k === "userAgent" ? `on ${value(k, v)}` : `${words(k)}: ${value(k, v)}`));
  return parts.length ? parts.join(", ") : null;
}

export function noteOf(summary: Summary): string | null {
  if (!summary) return null;
  if (summary.note) return summary.note;
  return pairs(summary.after) ?? pairs(summary.before);
}

/** "approval_policy.create" → { group: "Approval policy", verb: "create" }; "workspace_membership" → "Workspace membership". */
export const humanize = (code: string) => {
  const s = code.replace(/_/g, " ");
  return s.charAt(0).toUpperCase() + s.slice(1);
};
export function actionLabel(action: string): { group: string; verb: string | null } {
  const [group, ...rest] = action.split(".");
  return { group: humanize(group ?? action), verb: rest.join(".").replace(/_/g, " ") || null };
}
