"use client";

/*
 * Draft the script with AI. The draft replaces the lines; a person reads it
 * before anything is made, and the prompt forbids a presenter posing as a
 * customer (FTC endorsement rule).
 */
import { useState } from "react";
import { Button, Input, NativeSelect, Textarea } from "@wizeworks/silicaui-react";
import { ANGLE_LABELS, SCRIPT_SECONDS, type Angle } from "@/lib/ugc/angles";
import type { UgcEditorData } from "./types";
import type { UgcEditorState } from "./use-ugc-editor";

const Label = ({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) => <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-secondary">{children}</label>;

export function DraftPanel({ data, state }: { data: UgcEditorData; state: UgcEditorState }) {
  const [product, setProduct] = useState(data.brief?.product ?? "");
  const [audience, setAudience] = useState(data.brief?.audience ?? "");
  const [angle, setAngle] = useState<Angle>((data.brief?.angle as Angle) ?? "problem_solution");
  const [seconds, setSeconds] = useState(data.brief?.seconds ?? 30);
  if (!data.aiReady) return null;
  const replaces = state.lines.some((l) => l.text.trim());
  const go = () => {
    if (replaces && !window.confirm("The draft replaces the lines you have now. Continue?")) return;
    state.draft({ product, audience, angle, seconds });
  };

  return (
    <section className="rounded-box border border-base-300 p-5" aria-label="Draft the script with AI">
      <h2 className="text-base font-semibold">Draft the script with AI</h2>
      <p className="mt-1 text-xs text-secondary">The draft replaces the lines below. Read every line before you make the video. A presenter never speaks as a customer.</p>
      <div className="mt-3.5 flex flex-col gap-3">
        <div>
          <Label htmlFor="ugc-product">What are you selling?</Label>
          <Textarea id="ugc-product" rows={2} className="w-full text-sm" maxLength={600} value={product} disabled={state.rendering} onChange={(e) => setProduct(e.target.value)} placeholder="The product, and the one thing it does for people." />
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_7rem]">
          <div>
            <Label htmlFor="ugc-audience">Who is it for?</Label>
            <Input id="ugc-audience" size="sm" className="w-full" maxLength={200} value={audience} disabled={state.rendering} onChange={(e) => setAudience(e.target.value)} placeholder="Developers on small teams" />
          </div>
          <div>
            <Label htmlFor="ugc-angle">Angle</Label>
            <NativeSelect id="ugc-angle" size="sm" className="w-full" value={angle} disabled={state.rendering} onChange={(e) => setAngle(e.target.value as Angle)}>
              {Object.entries(ANGLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </NativeSelect>
          </div>
          <div>
            <Label htmlFor="ugc-seconds">Length</Label>
            <NativeSelect id="ugc-seconds" size="sm" className="w-full" value={seconds} disabled={state.rendering} onChange={(e) => setSeconds(Number(e.target.value))}>
              {SCRIPT_SECONDS.map((s) => <option key={s} value={s}>{s} s</option>)}
            </NativeSelect>
          </div>
        </div>
        <div>
          <Button size="sm" onClick={go} disabled={state.pending || state.rendering || product.trim().length < 8}>Draft script</Button>
        </div>
      </div>
    </section>
  );
}
