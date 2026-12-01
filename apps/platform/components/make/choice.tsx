"use client";

/* A short row of mutually exclusive choices (Top / Middle / Bottom), as a radio group. */
type Option = { value: string; label: string };

export function Choice({ label, value, options, onChange, disabled, showLabel = true }: { label: string; value: string; options: Option[]; onChange: (v: string) => void; disabled?: boolean; showLabel?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {showLabel && <span className="text-sm text-secondary">{label}</span>}
      <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={disabled}
              onClick={() => onChange(o.value)}
              className={`min-h-9 rounded-field border px-3 text-sm disabled:opacity-50 ${on ? "border-neutral bg-neutral font-semibold text-neutral-content" : "border-base-300 bg-base-100 hover:border-base-content/40"}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
