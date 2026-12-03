"use client";

import { useState } from "react";
import { Button, Input } from "@wizeworks/silicaui-react";
import { saveHashtagSet } from "@/lib/actions/hashtag-sets";
import { useActionFeedback } from "@/lib/use-action-feedback";

const TAG = /#[\p{L}\p{N}_]+/gu;

/** The hashtags already typed in this post, once each, in order. */
export const tagsIn = (text: string) => [...new Set(text.match(TAG) ?? [])];

/** Save the post's own hashtags as a set without leaving Create. */
export function SaveTagsAsSet({ workspaceId, text, saved, onSaved }: { workspaceId: string; text: string; saved: string[][]; onSaved: () => void }) {
  const tags = tagsIn(text);
  const key = (t: string[]) => t.map((x) => x.replace(/^#/, "").toLowerCase()).sort().join(" ");
  const [name, setName] = useState("");
  const { run, pending } = useActionFeedback();
  if (tags.length === 0 || saved.some((t) => key(t) === key(tags))) return null;
  const save = () => run(() => saveHashtagSet({ workspaceId, name, tags: tags.join(" ") }), (r) => { if (!r.error) { setName(""); onSaved(); } });
  return (
    <form className="mt-3 border-t border-base-300 pt-3" onSubmit={(e) => { e.preventDefault(); save(); }}>
      <p className="text-sm">Save the {tags.length} hashtag{tags.length > 1 ? "s" : ""} in this post as a set</p>
      <p className="mt-0.5 truncate text-xs text-secondary">{tags.join(" ")}</p>
      <div className="mt-2 flex gap-2">
        <Input size="sm" className="min-w-0 flex-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Set name, e.g. Fresno" aria-label="Set name" />
        <Button type="submit" size="sm" variant="outline" color="neutral" loading={pending} disabled={!name.trim()}>Save set</Button>
      </div>
    </form>
  );
}
