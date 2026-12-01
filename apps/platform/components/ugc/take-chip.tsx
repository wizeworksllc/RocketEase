/* A take's status: always an icon AND a word, never colour alone. */
import type { TakeStatus } from "@/lib/ugc/status";

const LOOK: Record<TakeStatus, { icon: string; word: string; cls: string }> = {
  todo: { icon: "○", word: "not made", cls: "text-secondary" },
  working: { icon: "◌", word: "making", cls: "text-secondary" },
  done: { icon: "✓", word: "done", cls: "text-success" },
  failed: { icon: "!", word: "failed", cls: "text-error" },
};

export function TakeChip({ label, status }: { label: string; status: TakeStatus }) {
  const l = LOOK[status];
  return (
    <span className={`inline-flex items-center gap-1 font-medium ${l.cls}`}>
      <span aria-hidden="true">{l.icon}</span>
      {label} {l.word}
    </span>
  );
}
