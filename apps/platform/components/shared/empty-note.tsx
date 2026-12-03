import type { ReactNode } from "react";

/** The one empty state for a Settings list: a dashed box, never an empty table. */
export function EmptyNote({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <p className={`rounded-box border border-dashed border-base-300 px-4 py-6 text-center text-sm text-secondary ${className}`}>{children}</p>;
}
