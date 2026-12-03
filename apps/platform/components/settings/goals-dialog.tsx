"use client";

import { useState } from "react";
import { Button, Checkbox, Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@wizeworks/silicaui-react";
import { GOALS, GOAL_KEYS, type GoalKey } from "@/lib/actions/settings/catalog";
import { setWorkspaceGoals } from "@/lib/actions/settings/goals";
import { useActionFeedback } from "@/lib/use-action-feedback";

/** Change goals from Settings without re-entering onboarding, which would carry on to "First post". */
export function GoalsDialog({ workspaceId, initial }: { workspaceId: string; initial: GoalKey[] }) {
  const { run, pending, toast } = useActionFeedback();
  const [open, setOpen] = useState(false);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const goals = new FormData(e.currentTarget).getAll("goals").map(String).filter((g): g is GoalKey => (GOAL_KEYS as readonly string[]).includes(g));
    if (goals.length === 0) return toast.add({ title: "Pick at least one goal.", type: "error" });
    run(() => setWorkspaceGoals({ workspaceId, goals }), (r) => { if (!r.error) setOpen(false); });
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button size="sm" variant="outline" color="neutral" className="ml-2" onClick={() => setOpen(true)}>Change</Button>
      <DialogContent className="max-w-130">
        <DialogTitle>Goals</DialogTitle>
        <DialogDescription className="mt-1 text-sm text-secondary">Pick as many as apply. Every feature stays on either way.</DialogDescription>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
          <ul className="flex flex-col gap-2">
            {GOALS.map((g) => (
              <li key={g.key}>
                <label className="flex cursor-pointer items-center gap-3 rounded-field border border-base-300 px-3 py-2.5">
                  <span className="flex-1"><span className="block text-sm font-semibold">{g.label}</span><span className="block text-sm text-secondary">{g.desc}</span></span>
                  <Checkbox name="goals" value={g.key} defaultChecked={initial.includes(g.key)} aria-label={g.label} />
                </label>
              </li>
            ))}
          </ul>
          <div className="flex justify-end gap-2">
            <DialogClose><Button type="button" size="sm" variant="ghost" color="neutral">Cancel</Button></DialogClose>
            <Button type="submit" size="sm" color="primary" loading={pending}>Save goals</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
