"use client";

/* Step 1: what the video promotes, and how long it runs. */
import { Textarea } from "@wizeworks/silicaui-react";
import { SCRIPT_SECONDS } from "@/lib/ugc/angles";
import { Choice } from "../choice";
import type { TalkingState } from "./use-talking";

export function BriefSection({ state, fromKit }: { state: TalkingState; fromKit: boolean }) {
  const { brief, setBrief, rendering } = state;
  return (
    <section aria-labelledby="mk-brief" className="flex flex-col gap-3 rounded-box border border-base-300 p-5">
      <h2 id="mk-brief" className="text-base font-semibold">1. What are you promoting?</h2>
      <label htmlFor="mk-brief-text" className="text-sm text-secondary">
        {fromKit ? "Filled in from your brand kit. Change it for this video." : "Say what it is and who it is for, in a sentence or two."}
      </label>
      <Textarea id="mk-brief-text" rows={2} maxLength={1200} value={brief.product} disabled={rendering} onChange={(e) => setBrief({ ...brief, product: e.target.value })} placeholder="What it is and who it is for. For example: our new lunch menu, for people who work nearby." />
      <div className="flex flex-wrap items-center gap-3">
        <Choice
          label="Length"
          value={String(brief.seconds)}
          disabled={rendering}
          options={SCRIPT_SECONDS.map((s) => ({ value: String(s), label: `${s} s` }))}
          onChange={(v) => setBrief({ ...brief, seconds: Number(v) })}
        />
        <span className="text-sm text-secondary">One video, sized for Reels, TikTok and Shorts.</span>
      </div>
    </section>
  );
}
