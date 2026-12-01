/*
 * Move one UGC video one step closer to a finished cut.
 *
 * Run by the `ugc.advance` job, which re-queues itself while takes render.
 * Every spend goes through createMediaJob, so each line is consent-checked,
 * capped, metered and audited like any other generation. Nothing here calls a
 * vendor. A take's key comes from what it is (keys.ts), so running this twice
 * finds the first run's jobs instead of paying again.
 */
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ugcVideo, type Presenter, type UgcVideo } from "@/db/schema/ugc";
import { createMediaJob } from "@/lib/media/jobs";
import { finishUgc, speechMs, type Take } from "./finish";
import { performKey, voiceKey, type VoiceChoice } from "./keys";
import { checkPresenter } from "./presenters";
import { isPerformed, UGC_ASPECT } from "./rules";
import { failRun, RUN_DEADLINE_MS, stillRunning, tokenOf, type RunToken } from "./run";
import { loadTakeJobs } from "./status";
import { decideTake, type TakeJob } from "./takes";

export type AdvanceResult = { state: "waiting" | "ready" | "skipped" } | { state: "failed"; reason: string };

/** `started` stops two identical lines starting one take twice in a single pass. */
type Run = { video: UgcVideo; token: RunToken; face: Presenter; voice: VoiceChoice; userId: string; jobs: TakeJob[]; started: Set<string> };

export async function advanceUgc(ugcId: string): Promise<AdvanceResult> {
  const [video] = await db.select().from(ugcVideo).where(eq(ugcVideo.id, ugcId));
  if (!video || video.state !== "rendering") return { state: "skipped" };
  const token = tokenOf(video);
  try {
    return await step(video, token);
  } catch (err) {
    // Unexpected throws (storage, ffmpeg, the database) end the run with a reason, never a spinner.
    return fail(token, `Something went wrong while making the video: ${err instanceof Error ? err.message : String(err)}. Finished takes are kept; press Make video to try again.`);
  }
}

async function step(video: UgcVideo, token: RunToken): Promise<AdvanceResult> {
  const run = await prepare(video, token);
  if ("error" in run) return fail(token, run.error);

  const takes: Take[] = [];
  let waiting = false;
  for (let i = 0; i < video.lines.length; i++) {
    const s = await advanceLine(run, i);
    if ("error" in s) return fail(token, s.error);
    if (!s.take) waiting = true;
    else takes.push(s.take);
  }
  if (!waiting) {
    const done = await finishUgc(video, takes, token);
    return "error" in done ? fail(token, done.error) : { state: "ready" };
  }
  if (video.renderStartedAt && Date.now() - video.renderStartedAt.getTime() > RUN_DEADLINE_MS) {
    return fail(token, "This video was still waiting on a take after an hour, so it was stopped. Finished takes are kept; press Make video to try again.");
  }
  return { state: "waiting" };
}

async function prepare(video: UgcVideo, token: RunToken): Promise<Run | { error: string }> {
  if (!video.presenterId) return { error: "Pick a presenter first." };
  if (!video.voiceModelKey || !video.vendorVoice) return { error: "Pick a voice first." };
  const face = await checkPresenter(video.workspaceId, video.presenterId, video.usage);
  if ("error" in face) return face;
  const userId = video.renderedByUserId ?? video.createdByUserId;
  if (!userId) return { error: "Nobody is recorded as having asked for this video." };
  const jobs = await loadTakeJobs(video.workspaceId, video.createdAt);
  return { video, token, face: face.presenter, voice: { modelKey: video.voiceModelKey, vendorVoice: video.vendorVoice }, userId, jobs, started: new Set() };
}

type LineStep = { take: Take | null } | { error: string };

/** The voice first; then, once it exists, the on-camera clip that lip-syncs to it. */
async function advanceLine(run: Run, i: number): Promise<LineStep> {
  const line = run.video.lines[i];
  const said = decideTake(voiceKey(run.video.id, line.text, run.voice), run.jobs, run.video.renderStartedAt);
  if (said.kind === "failed") return { error: `Line ${i + 1}'s voice: ${said.reason}` };
  if (said.kind === "start") return spend(run, said.key, { jobKind: "voiceover", prompt: line.text.trim(), vendorVoice: run.voice.vendorVoice, modelKey: run.voice.modelKey }, i);
  if (said.kind === "wait") return { take: null };
  if (!isPerformed(line)) return { take: { line, voiceAssetId: said.assetId, clipAssetId: null } };

  const shown = decideTake(performKey(run.video.id, said.assetId, run.face), run.jobs, run.video.renderStartedAt);
  if (shown.kind === "failed") return { error: `Line ${i + 1} on camera: ${shown.reason}` };
  if (shown.kind === "wait") return { take: null };
  if (shown.kind === "done") return { take: { line, voiceAssetId: said.assetId, clipAssetId: shown.assetId } };
  // Measured only when a performance is about to be paid for: its length is billed.
  const voiceMs = await speechMs(run.video.workspaceId, said.assetId);
  if (voiceMs === null) return { error: `Line ${i + 1}'s voice could not be read back.` };
  return spend(run, shown.key, {
    jobKind: "performance",
    prompt: run.face.direction ?? "",
    aspect: UGC_ASPECT,
    durationSeconds: Math.ceil(voiceMs / 1000),
    presenterId: run.face.id,
    references: [{ assetId: run.face.portraitAssetId, role: "talent" }, { assetId: said.assetId, role: "speech" }],
  }, i);
}

async function spend(run: Run, key: string, spec: Parameters<typeof createMediaJob>[0]["spec"], i: number): Promise<LineStep> {
  if (run.started.has(key)) return { take: null };
  // Stop, or a newer Make press, ends spending at once, not at the end of this pass.
  if (!(await stillRunning(run.token))) return { error: "stopped" };
  run.started.add(key);
  const res = await createMediaJob({
    organizationId: run.video.organizationId,
    workspaceId: run.video.workspaceId,
    userId: run.userId,
    usage: run.video.usage,
    idempotencyKey: key,
    spec,
  });
  return "error" in res ? { error: `Line ${i + 1}: ${res.error}` } : { take: null };
}

async function fail(token: RunToken, reason: string): Promise<AdvanceResult> {
  await failRun(token, reason);
  return { state: "failed", reason };
}
