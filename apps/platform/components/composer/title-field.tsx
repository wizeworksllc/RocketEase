"use client";

import { useTransition } from "react";
import { Button, Input, Label, useToast } from "@wizeworks/silicaui-react";
import { suggestTitle } from "@/lib/actions/ai";
import { isStaleBuildError, markUpdate } from "@/lib/release";
import type { ComposerState } from "./use-composer";

const HELP = "Names the post in Calendar and Content. YouTube uses it as the video title.";
const NOTHING_NEW = "No other title to suggest yet. Type one, or write more of the post first.";

type Props = { s: ComposerState; workspaceId: string; itemId: string };

/** A suggestion is the person's pick once taken, so the text no longer renames it. */
function useSuggestion({ s, workspaceId, itemId }: Props) {
  const toast = useToast();
  const [pending, start] = useTransition();
  const suggest = () =>
    start(async () => {
      try {
        const r = await suggestTitle({ workspaceId, itemId, text: s.text, current: s.title });
        if (!("title" in r)) return void toast.add({ title: r.error ?? "Could not suggest a title.", type: "error", timeout: 7000 });
        if (r.title === s.title) return void toast.add({ title: r.note ?? NOTHING_NEW, timeout: 7000 });
        s.setTitle(r.title);
        if (r.note) toast.add({ title: `${r.note} Used the first line of the post instead.`, timeout: 7000 });
      } catch (e) {
        if (!isStaleBuildError(e)) throw e;
        markUpdate("failed");
      }
    });
  return { suggest, pending };
}

/** The post's name: required, first, and the title YouTube publishes unless a channel overrides it. */
export function TitleField(props: Props) {
  const { s } = props;
  const { suggest, pending } = useSuggestion(props);
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="post-title" className="text-sm font-semibold">Title <span className="ml-1 text-xs font-normal text-secondary">Required</span></Label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Input id="post-title" size="lg" value={s.title} onChange={(e) => s.setTitle(e.target.value)} required aria-required="true" aria-invalid={Boolean(s.titleError)} aria-describedby="post-title-help" color={s.titleError ? "error" : undefined} maxLength={200} placeholder="Name this post" className="flex-1 text-lg font-semibold" />
        <Button size="lg" variant="outline" color="neutral" onClick={suggest} loading={pending}>Suggest another</Button>
      </div>
      <p id="post-title-help" className={`text-xs ${s.titleError ? "font-semibold text-error" : "text-secondary"}`} role={s.titleError ? "alert" : undefined}>{s.titleError ?? HELP}</p>
    </div>
  );
}
