"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Textarea } from "@wizeworks/silicaui-react";
import { SendIcon } from "@rocketease/ui/icons";
import { createDraft, saveDraft } from "@/lib/actions/content";
import { workspacePath } from "@/lib/nav";
import { useActionFeedback } from "@/lib/use-action-feedback";
import { NetMark } from "../net-mark";
import { StepIntro } from "./frame";
import { buttonClasses } from "@wizeworks/silicaui-react/server";

type Channel = { id: string; name: string; network: string };

/** Step 5: a short first draft that opens in Create for media, per-channel tweaks, and scheduling. */
export function FirstPostStep({ workspaceId, channels, doneHref }: { workspaceId: string; channels: Channel[]; doneHref: string }) {
  const { toast, router } = useActionFeedback();
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [selected, setSelected] = useState<string[]>(channels.map((c) => c.id));
  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const start = async () => {
    setPending(true);
    const created = await createDraft(workspaceId);
    if ("error" in created && created.error) { toast.add({ title: created.error, type: "error" }); setPending(false); return; }
    const itemId = (created as { itemId: string }).itemId;
    const saved = await saveDraft({ workspaceId, itemId, sharedText: text, channelIds: selected });
    if (saved && "error" in saved && saved.error) { toast.add({ title: saved.error, type: "error" }); setPending(false); return; }
    router.push(`${workspacePath(workspaceId, "create")}?item=${itemId}&onboarding=1`);
  };

  return (
    <div>
      <StepIntro icon={<SendIcon size={22} />} title="Let's create your first post" copy="Kick things off by drafting a post for your audience." />
      <div className="rounded-box border border-base-300 p-3">
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Channels">
          {channels.map((c) => {
            const on = selected.includes(c.id);
            return <button key={c.id} type="button" onClick={() => toggle(c.id)} aria-pressed={on} className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-sm ${on ? "border-base-content" : "border-base-300 text-secondary line-through"}`}><NetMark network={c.network} size={16} />{c.name}</button>;
          })}
          {channels.length === 0 && <span className="text-sm text-secondary">No channels connected yet. You can still write a draft.</span>}
        </div>
        <Textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Small daily choices. Big long-term results…" className="mt-3 w-full text-sm" aria-label="Post text" />
        <div className="mt-2 flex items-center justify-between text-xs text-secondary"><span>Add media, hashtags, and per-channel edits in Create.</span><span>{text.length} / 2,200</span></div>
      </div>
      <div className="mt-6 flex flex-col items-center gap-2">
        <Button color="primary" size="lg" block loading={pending} disabled={!text.trim()} onClick={start}>Continue in Create</Button>
        <Link href={doneHref} className={buttonClasses({ variant: "ghost", color: "neutral" })}>Skip for now</Link>
      </div>
    </div>
  );
}
