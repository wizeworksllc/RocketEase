"use client";

/* "Person talking", start to finish on one page: brief, face, script, captions, and the Make column. */
import { BriefSection } from "./brief-section";
import { CaptionsSection } from "./captions-section";
import { EndCardSection } from "./end-card-section";
import { FacesSection } from "./faces-section";
import { MakeAside } from "./make-aside";
import { ScriptSection } from "./script-section";
import type { TalkingData } from "./types";
import type { TalkingState } from "./use-talking";

export function TalkingEditor({ data, state }: { data: TalkingData; state: TalkingState }) {
  const face = data.faces.find((f) => f.id === state.presenterId) ?? data.faces[0];
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <BriefSection state={state} fromKit={!data.brief && Boolean(data.brandBrief)} />
        <FacesSection data={data} state={state} />
        <ScriptSection data={data} state={state} />
        <CaptionsSection state={state} portraitUrl={face?.portraitUrl ?? null} />
        <EndCardSection data={data} state={state} />
      </div>
      <MakeAside data={data} state={state} />
    </div>
  );
}
