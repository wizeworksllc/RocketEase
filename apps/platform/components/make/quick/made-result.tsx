"use client";

/*
 * What was just made: the picture or clip, "Use in a post", and the way back
 * to make another. A clip still being made refreshes itself until it lands.
 */
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import type { MadeFile } from "@/lib/make/job";
import { workspacePath } from "@/lib/nav";
import type { QuickData } from "./types";

function File({ f }: { f: MadeFile }) {
  return f.kind === "video"
    ? <video src={f.url ?? undefined} controls playsInline className="max-h-150 w-full rounded-box bg-neutral object-contain" />
    : <img src={f.url ?? undefined} alt="What was made" className="max-h-150 w-full rounded-box bg-base-200 object-contain" />;
}

function Working({ noun }: { noun: string }) {
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 6000);
    return () => clearInterval(t);
  }, [router]);
  return (
    <div role="status" className="flex aspect-9/16 w-72 flex-col items-center justify-center gap-3 rounded-box bg-neutral p-6 text-center text-neutral-content">
      <span className="loading loading-lg" aria-hidden="true" />
      <span className="font-semibold">Making your {noun}</span>
      <span className="text-sm opacity-80">{noun === "picture" ? "This takes about a minute." : "This takes a few minutes."} You can leave this page; it lands in your library.</span>
    </div>
  );
}

/** The Make button is gone once the result shows; a keyboard user lands on the next step, not the page top. */
const focusWhenLost = (el: HTMLElement | null) => {
  if (el && document.activeElement === document.body) el.focus();
};

export function MadeResult({ data }: { data: QuickData }) {
  const again = workspacePath(data.workspaceId, `create/make?kind=${data.kind}`);
  const files = data.job?.state === "done" ? data.job.files : data.made;
  const noun = data.kind === "video" ? "clip" : "picture";
  if (data.job?.state === "working" || files.some((f) => !f.ready)) return <Working noun={noun} />;
  if (data.job?.state === "failed") {
    return (
      <div role="alert" className="flex max-w-xl flex-col gap-2 rounded-box border border-base-300 p-5">
        <span className="font-semibold text-error"><span aria-hidden="true">✕ </span>The {noun} could not be made</span>
        <span className="text-sm">{data.job.reason}</span>
        <Link href={again} className={`${buttonClasses({ color: "primary" })} self-start`}>Try again</Link>
      </div>
    );
  }
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3">{files.map((f) => <File key={f.assetId} f={f} />)}</div>
      <section aria-labelledby="q-next" className="flex flex-col gap-3 self-start rounded-box border border-base-300 p-5">
        <h2 id="q-next" className="text-base font-semibold">What next?</h2>
        {files[0] && <Link ref={focusWhenLost} href={workspacePath(data.workspaceId, `create?asset=${files[0].assetId}`)} className={buttonClasses({ color: "primary", size: "lg" })}>Use in a post</Link>}
        <p className="text-sm text-secondary">Opens Create post with this attached. There you write the title and text, then pick channels and a time.</p>
        <div className="flex flex-wrap gap-2">
          <Link href={again} className={buttonClasses({ variant: "outline", color: "neutral" })}>Make another</Link>
          {files[0]?.url && <a href={files[0].url} download className={buttonClasses({ variant: "outline", color: "neutral" })}>Download</a>}
        </div>
      </section>
    </div>
  );
}
