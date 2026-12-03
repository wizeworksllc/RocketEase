"use client";

/*
 * The preview's controls around the frame: placement tabs, the take stepper
 * and the accept section. State lives in the plan editor; these only draw it.
 */
import { Button } from "@wizeworks/silicaui-react";
import { CANVAS_SPECS } from "@/lib/media/canvas/specs";
import type { PlanEditorState } from "./use-plan-editor";
import type { EditorData } from "./types";

export function PlacementTabs({ state, data }: { state: PlanEditorState; data: EditorData }) {
  return (
    <div className="flex flex-wrap gap-2">
      {state.plan.placements.map((p) => {
        const a = data.acceptance.find((x) => x.placement === p);
        return (
          <button
            key={p}
            type="button"
            className={`btn btn-sm ${p === state.placement ? "btn-primary" : "btn-outline"}`}
            onClick={() => state.setPlacement(p)}
          >
            {CANVAS_SPECS[p].label}
            <span className="ml-1 text-xs opacity-70">{a?.state === "accepted" ? "✓" : a?.state === "stale" ? "reopened" : "draft"}</span>
          </button>
        );
      })}
    </div>
  );
}

type StepperProps = { index: number; count: number; onStep: (index: number) => void };

export function TakeStepper({ index, count, onStep }: StepperProps) {
  return (
    <div className="flex items-center gap-2 text-xs text-secondary">
      <button type="button" className="btn btn-outline btn-sm" onClick={() => onStep(Math.max(0, index - 1))} disabled={index === 0}>
        ‹
      </button>
      Take {index + 1} of {count} — plays through in plan order; assembly joins them into one file on accept
      <button type="button" className="btn btn-outline btn-sm" onClick={() => onStep(Math.min(count - 1, index + 1))} disabled={index >= count - 1}>
        ›
      </button>
    </div>
  );
}

const heading = (state: string | undefined) =>
  state === "accepted" ? "Accepted" : state === "stale" ? "Reopened — the plan changed after acceptance" : "Draft — a render is a preview until you accept it";

export function AcceptSection({ state, data }: { state: PlanEditorState; data: EditorData }) {
  const acceptance = data.acceptance.find((a) => a.placement === state.placement);
  const statuses = data.statuses.filter((s) => s.placement === state.placement);
  return (
    <section className="rounded-box border border-base-300 bg-base-100 p-4">
      <div className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{heading(acceptance?.state)}</h2>
          <p className="text-xs text-secondary">Accepting makes the final files for this size and checks them again. Nothing is published until you accept.</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button size="sm" color="primary" onClick={() => void state.accept(state.placement)} disabled={state.busy}>
            Accept this placement
          </Button>
          <Button size="sm" onClick={() => void state.accept()} disabled={state.busy}>
            Accept all
          </Button>
        </div>
      </div>

      {statuses.length > 0 && (
        <ul className="mb-2 text-xs text-secondary">
          {statuses.map((s) => (
            <li key={`${s.placement}-${s.variantId}`}>
              Variant {s.variantId}: {s.state === "current" ? "rendered and current" : s.state === "stale" ? "rendered, now stale" : "not rendered yet"}
            </li>
          ))}
        </ul>
      )}

      {data.issues.filter((i) => !i.placement || i.placement === state.placement).slice(0, 3).map((i, n) => (
        <p key={`${n}-${i.code}-${i.overlayId ?? i.placement ?? ""}`} className={`text-xs ${i.severity === "error" ? "text-error" : "text-warning"}`}>
          {i.message}
        </p>
      ))}

      <p className="mt-2 text-xs text-secondary">The browser preview approximates type metrics and the audio mix; the accepted render is authoritative.</p>
    </section>
  );
}
