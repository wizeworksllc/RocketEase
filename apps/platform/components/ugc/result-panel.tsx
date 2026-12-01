/* Where the takes stand, and the finished cut once there is one. */
import Link from "next/link";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { TakeChip } from "./take-chip";
import type { UgcEditorData } from "./types";

function Takes({ data }: { data: UgcEditorData }) {
  return (
    <ol className="flex flex-col gap-1.5 text-sm">
      {data.lines.map((line, i) => {
        const s = data.statuses.find((x) => x.lineId === line.id);
        if (!s) return null;
        return (
          <li key={line.id} className="flex flex-wrap items-center justify-between gap-x-3 text-xs">
            <span className="text-secondary">{i + 1} · {s.camera ? "on camera" : "cutaway"}</span>
            <span className="flex gap-3">
              <TakeChip label="Voice" status={s.voice} />
              {s.camera && <TakeChip label="Picture" status={s.camera} />}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function ResultPanel({ data }: { data: UgcEditorData }) {
  const showTakes = data.state === "rendering" || data.state === "failed";
  if (!showTakes && !data.cut) return null;
  return (
    <section className="rounded-box border border-base-300 p-5" aria-label="Result">
      <h2 className="mb-3 text-base font-semibold">{data.state === "rendering" ? "Making the video" : data.state === "failed" ? "The video stopped" : "Your video"}</h2>
      {data.state === "failed" && data.error && <p className="mb-3 text-sm text-error">! {data.error}</p>}
      {showTakes && <Takes data={data} />}
      {data.state === "rendering" && <p className="mt-3 text-xs text-secondary">This page updates by itself. You can leave it; the video keeps being made.</p>}
      {data.cut?.url && (
        <>
          <video src={data.cut.url} controls playsInline preload="metadata" className="mt-3 aspect-9/16 w-full rounded-box bg-neutral" />
          <div className="mt-3 flex flex-wrap gap-2">
            <a className={buttonClasses({ size: "sm" })} href={data.cut.url} download>Download</a>
            {data.contentItemId && <Link className={buttonClasses({ size: "sm", color: "primary" })} href={`/app/${data.workspaceId}/create/plan/${data.contentItemId}`}>Review and accept</Link>}
          </div>
          <p className="mt-2 text-xs text-secondary">This cut is a preview. Accept it in the plan editor to make the Reels, TikTok and Shorts files, then schedule the post. It is labelled as AI content where the network supports it.</p>
        </>
      )}
    </section>
  );
}
