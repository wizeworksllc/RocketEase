"use client";

/*
 * One URL per video, three screens: edit, making, ready. The state of the
 * row decides which; "?edit=1" opens a ready video for changes.
 */
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@wizeworks/silicaui-react";
import { KindSwitch, type MakeKind } from "../kind-switch";
import { TalkingEditor } from "./editor";
import { TalkingMaking } from "./making";
import { TalkingResult } from "./result";
import type { TalkingData } from "./types";
import { useTalking } from "./use-talking";

const HEAD = {
  edit: ["Make with AI", "Say what you are promoting. We write it and make it. Nothing posts until you say so."],
  making: ["Making your video", "This takes a few minutes. You can leave this page and come back."],
  ready: ["Your video is ready", "Watch it. If you like it, put it in a post. If not, change a line and make it again."],
} as const;

export function TalkingScreen({ data, editing, kinds, base }: { data: TalkingData; editing: boolean; kinds: MakeKind[]; base: string }) {
  const state = useTalking(data);
  const view = data.state === "rendering" ? "making" : data.state === "ready" && data.cut && !editing ? "ready" : "edit";
  const [title, lede] = HEAD[view];
  const router = useRouter();
  // Making again closes "?edit=1", so the finished video shows, not the editor.
  useEffect(() => {
    if (editing && data.state === "rendering") router.replace(base);
  }, [editing, data.state, base, router]);
  return (
    <div className="mx-auto flex w-full max-w-360 flex-col gap-6 px-6 py-6 lg:px-8">
      <header className="flex flex-col gap-1.5">
        <p className="text-sm text-secondary">Create › Make with AI</p>
        <h1 className="app-title">{title}</h1>
        <p className="text-secondary">{lede}</p>
      </header>
      {view === "edit" && <KindSwitch workspaceId={data.workspaceId} current="talking" available={kinds} />}
      {view === "ready" && (
        <div className="flex max-w-xl flex-col gap-1">
          <label htmlFor="mk-title" className="text-sm text-secondary">Title (it becomes the post title)</label>
          <Input id="mk-title" value={state.title} maxLength={120} onChange={(e) => state.setTitle(e.target.value)} />
        </div>
      )}
      {view === "edit" && <TalkingEditor data={data} state={state} />}
      {view === "making" && <TalkingMaking data={data} state={state} />}
      {view === "ready" && <TalkingResult data={data} state={state} editHref={`${base}?edit=1`} />}
    </div>
  );
}
