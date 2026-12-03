"use client";

/*
 * How the app explains something (images/tooltips.png). Hint: one or two lines on hover and focus.
 * HelpPanel: longer help, opened by click. A native `title=` only shows the full text of a cut-off label.
 */
import { Fragment, type ReactElement, type ReactNode } from "react";
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger, Tooltip } from "@wizeworks/silicaui-react";

type Side = "top" | "bottom" | "left" | "right";

/** No text = the trigger renders untouched. Pass plain text: the tooltip owns colour and size. */
export function Hint({ text, children, side }: { text?: ReactNode; children: ReactElement; side?: Side }) {
  if (!text) return children;
  return <Tooltip content={text} side={side} delay={150}>{children}</Tooltip>;
}

/** A value we do not have: an em dash, underlined when there is a reason to read. Never a 0. */
export function MissingValue({ reason, label }: { reason?: string | null; label?: string }) {
  if (!reason) return <span className="text-secondary">—</span>;
  return (
    <Hint text={reason}>
      <span tabIndex={0} className="cursor-help text-secondary underline decoration-dotted underline-offset-4">
        —<span className="sr-only">{label ? `${label} unavailable: ` : "Unavailable: "}{reason}</span>
      </span>
    </Hint>
  );
}

const TRIGGER =
  "relative ml-1 inline-flex h-4.5 w-4.5 shrink-0 items-center after:absolute after:-inset-1 after:rounded-full justify-center rounded-full border border-base-300 text-xs text-secondary " +
  "hover:border-base-content hover:text-base-content data-[popup-open]:border-base-content data-[popup-open]:bg-base-200 data-[popup-open]:text-base-content";

/**
 * The "i" button (or `trigger`, a button) and its white panel.
 * Opens on click, Enter or Space; closes on Esc, outside click or ×.
 */
export function HelpPanel({ title, label, trigger, children }: { title: string; label?: string; trigger?: ReactElement; children: ReactNode }) {
  return (
    <Popover>
      <PopoverTrigger>
        {trigger ?? <button type="button" aria-label={label ?? `About ${title}`} className={TRIGGER}>i</button>}
      </PopoverTrigger>
      <PopoverContent side="bottom" align="start" className="w-80 text-sm font-normal">
        <div className="flex items-start justify-between gap-3">
          <PopoverTitle className="text-sm font-semibold">{title}</PopoverTitle>
          <PopoverClose>
            <button type="button" aria-label="Close" className="-mr-1 -mt-1 rounded-field px-1 text-base leading-none text-secondary hover:text-base-content">×</button>
          </PopoverClose>
        </div>
        {children}
      </PopoverContent>
    </Popover>
  );
}

/** Labelled detail rows under a ruled line, e.g. Formula / Sources / Freshness. */
export function HelpRows({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="mt-3 grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1.5 border-t border-base-300 pt-3 text-hint">
      {rows.map(([k, v]) => (
        <Fragment key={k}>
          <dt className="text-secondary">{k}</dt>
          <dd>{v}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

/** A caveat inside a panel: icon + text, so it never relies on colour alone. */
export function HelpNote({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 flex gap-2 rounded-field border border-base-300 bg-base-200/50 px-2.5 py-2 text-hint">
      <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-warning">
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01" />
      </svg>
      <span>{children}</span>
    </p>
  );
}
