import { Badge } from "@wizeworks/silicaui-react";

const CHECK = <path d="m3.5 8.5 3 3 6-7" />;
const CLOCK = <><circle cx="8" cy="8" r="5.5" /><path d="M8 5v3l2 1.5" /></>;
const WARN = <><path d="M8 2.5 14 13H2z" /><path d="M8 6.5v3M8 11.3v.2" /></>;
const RUN: Record<string, { label: string; color: "success" | "info" | "warning" | "error"; icon: React.ReactNode }> = {
  done: { label: "Ready", color: "success", icon: CHECK },
  running: { label: "Making", color: "info", icon: CLOCK },
  queued: { label: "Waiting", color: "warning", icon: CLOCK },
  failed: { label: "Failed", color: "error", icon: WARN },
};

/** A report run's state: an icon AND a word, never colour alone. */
export function RunStatus({ status }: { status: string }) {
  const s = RUN[status] ?? { label: status, color: "info" as const, icon: CLOCK };
  return (
    <Badge size="sm" variant="soft" color={s.color} className="gap-1.5 whitespace-nowrap">
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">{s.icon}</svg>
      {s.label}
    </Badge>
  );
}
