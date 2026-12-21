"use client";

import { Checkbox } from "@wizeworks/silicaui-react";

export type Choice = { id: string; name: string; detail: string | null };
export type OfferedScope = { scope: string; label: string; plain: string; onByDefault: boolean };
export const ALL_WORKSPACES = "*";

const toggle = (list: string[], v: string, on: boolean) => (on ? [...list, v] : list.filter((x) => x !== v));

export function WorkspacePicker({ workspaces, picked, onChange }: { workspaces: Choice[]; picked: string[]; onChange: (ids: string[]) => void }) {
  const all = picked.includes(ALL_WORKSPACES);
  return (
    <fieldset className="flex flex-col gap-2.5">
      <legend className="mb-2.5 text-sm font-semibold">Which workspaces</legend>
      <div className="flex max-h-60 flex-col gap-2.5 overflow-y-auto">
        {workspaces.map((w) => (
          <label key={w.id} className="flex items-start gap-2.5 text-sm">
            <Checkbox size="sm" className="mt-px" checked={all || picked.includes(w.id)} disabled={all} onChange={(e) => onChange(toggle(picked, w.id, e.target.checked))} />
            <span className="min-w-0 break-words">{w.name}{w.detail && <span className="ml-2 text-secondary">{w.detail}</span>}</span>
          </label>
        ))}
      </div>
      <label className="flex items-start gap-2.5 text-sm text-secondary">
        <Checkbox size="sm" className="mt-px" checked={all} onChange={(e) => onChange(e.target.checked ? [ALL_WORKSPACES] : [workspaces[0].id])} />
        All workspaces, and new ones
      </label>
    </fieldset>
  );
}

export function PermissionPicker({ offered, scopes, onChange }: { offered: OfferedScope[]; scopes: string[]; onChange: (scopes: string[]) => void }) {
  return (
    <fieldset className="flex flex-col gap-2.5 border-t border-base-300 pt-5">
      <legend className="float-left w-full text-sm font-semibold">What it can do</legend>
      {offered.map((s) => (
        <label key={s.scope} className="flex items-start gap-2.5 text-sm">
          <Checkbox size="sm" className="mt-px" checked={scopes.includes(s.scope)} onChange={(e) => onChange(toggle(scopes, s.scope, e.target.checked))} />
          <span>{s.label}<span className="mt-0.5 block text-xs text-secondary">{s.plain}</span></span>
        </label>
      ))}
      {!offered.length && <p className="text-sm text-secondary">Your role holds none of the things an app can do, so there is nothing to allow.</p>}
    </fieldset>
  );
}
