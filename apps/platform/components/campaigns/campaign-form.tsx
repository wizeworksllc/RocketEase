"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@wizeworks/silicaui-react";
import { createCampaign, updateCampaign, type CampaignInput } from "@/lib/actions/campaigns";
import { OBJECTIVE_LABEL } from "@/lib/campaigns/format";
import { workspacePath } from "@/lib/nav";
import { useActionFeedback } from "@/lib/use-action-feedback";

export type CampaignFormInitial = Partial<CampaignInput> & { id?: string };
type Props = { workspaceId: string; initial: CampaignFormInitial; members: { id: string; name: string }[]; defaultOwnerId?: string; onDone?: () => void };

const Field = ({ label, hint, children, className = "" }: { label: string; hint?: string; children: React.ReactNode; className?: string }) => (
  <label className={`flex min-w-0 flex-col gap-1.5 text-sm ${className}`}><span className="font-medium">{label}</span>{children}{hint && <span className="text-xs text-secondary">{hint}</span>}</label>
);

/** A campaign runs whole days: start at the day's first minute, end at its last, in the workspace zone. */
const day = (local: string | undefined) => (local ?? "").slice(0, 10);
const fromDay = (d: string, edge: "start" | "end") => (d ? `${d}T${edge === "start" ? "00:00" : "23:59"}` : "");

/** Create/edit form (flows.md step 1): name, objective, dates, owner, optional budget, tracking. */
export function CampaignForm({ workspaceId, initial, members, defaultOwnerId, onDone }: Props) {
  const router = useRouter();
  const { run, pending } = useActionFeedback();
  const [v, setV] = useState<CampaignInput>({
    name: initial.name ?? "", description: initial.description ?? "", objective: initial.objective ?? "engagement", startAt: day(initial.startAt), endAt: day(initial.endAt),
    ownerUserId: initial.ownerUserId ?? defaultOwnerId ?? "", budgetAmount: initial.budgetAmount ?? "", currency: initial.currency ?? "USD", tracking: initial.tracking ?? {}, tags: initial.tags ?? [],
  });
  const [tags, setTags] = useState(v.tags.join(", "));
  const set = <K extends keyof CampaignInput>(k: K, val: CampaignInput[K]) => setV((s) => ({ ...s, [k]: val }));
  const track = (k: keyof CampaignInput["tracking"], val: string) => setV((s) => ({ ...s, tracking: { ...s.tracking, [k]: val } }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = { ...v, startAt: fromDay(v.startAt, "start"), endAt: fromDay(v.endAt, "end"), tags: tags.split(",").map((t) => t.trim()).filter(Boolean) };
    if (initial.id) run(() => updateCampaign(workspaceId, initial.id!, input), (r) => { if (!r.error) onDone?.(); });
    else run(() => createCampaign(workspaceId, input), (r) => { if (!r.error && r.id) { onDone?.(); router.push(workspacePath(workspaceId, `campaigns/${r.id}`)); } });
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
        <Field label="Campaign name"><input className="input w-full" required value={v.name} onChange={(e) => set("name", e.target.value)} placeholder="January Intro Offer" /></Field>
        <Field label="Objective"><select className="select w-full" value={v.objective} onChange={(e) => set("objective", e.target.value)}>{(Object.keys(OBJECTIVE_LABEL) as (keyof typeof OBJECTIVE_LABEL)[]).map((o) => (<option key={o} value={o}>{OBJECTIVE_LABEL[o]}</option>))}</select></Field>
      </div>
      <Field label="Description"><textarea className="textarea w-full" rows={2} value={v.description} onChange={(e) => set("description", e.target.value)} placeholder="What it is for, and how you will know it worked." /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="First day"><input type="date" className="input w-full" value={v.startAt} onChange={(e) => set("startAt", e.target.value)} /></Field>
        <Field label="Last day"><input type="date" className="input w-full" min={v.startAt || undefined} value={v.endAt} onChange={(e) => set("endAt", e.target.value)} /></Field>
        <Field label="Owner"><select className="select w-full" value={v.ownerUserId} onChange={(e) => set("ownerUserId", e.target.value)}><option value="">Unassigned</option>{members.map((m) => (<option key={m.id} value={m.id}>{m.name}</option>))}</select></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_auto_2fr]">
        <Field label="Planned budget (optional)" hint="Caps ads started from this campaign."><input type="number" min={0} step="0.01" className="input w-full" value={v.budgetAmount} onChange={(e) => set("budgetAmount", e.target.value)} placeholder="5000" /></Field>
        <Field label="Currency"><input className="input w-24 uppercase" maxLength={3} value={v.currency} onChange={(e) => set("currency", e.target.value)} /></Field>
        <Field label="Tags (optional)" hint="Separate tags with commas."><input className="input w-full" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="new year, intro offer" /></Field>
      </div>
      <details className="rounded-field border border-base-300 px-4 py-3">
        <summary className="cursor-pointer text-sm font-medium">Link tracking (optional)</summary>
        <p className="mt-2 text-xs text-secondary">Tags added to links in ads you start here, so your website analytics can tell which visits came from this campaign.</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Field label="Source (utm_source)"><input className="input w-full" value={v.tracking.utmSource ?? ""} onChange={(e) => track("utmSource", e.target.value)} placeholder="social" /></Field>
          <Field label="Medium (utm_medium)"><input className="input w-full" value={v.tracking.utmMedium ?? ""} onChange={(e) => track("utmMedium", e.target.value)} placeholder="paid" /></Field>
          <Field label="Campaign (utm_campaign)"><input className="input w-full" value={v.tracking.utmCampaign ?? ""} onChange={(e) => track("utmCampaign", e.target.value)} placeholder="january-intro-offer" /></Field>
          <Field label="Link template"><input className="input w-full" value={v.tracking.linkTemplate ?? ""} onChange={(e) => track("linkTemplate", e.target.value)} placeholder="https://example.com/?utm_campaign={campaign}" /></Field>
        </div>
      </details>
      <p className="text-sm text-secondary">Spend and results come in from connected ad accounts.</p>
      <div className="flex gap-2"><Button type="submit" color="primary" loading={pending}>{initial.id ? "Save changes" : "Create campaign"}</Button>{onDone && <Button type="button" variant="outline" color="neutral" onClick={onDone}>Cancel</Button>}</div>
    </form>
  );
}
