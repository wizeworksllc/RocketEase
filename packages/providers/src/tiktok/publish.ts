/*
 * TikTok Content Posting API. Direct post: video via /post/publish/video/init/, photos
 * via /post/publish/content/init/ (DIRECT_POST). Draft: /post/publish/inbox/video/init/
 * or content/init with MEDIA_UPLOAD. Both are asynchronous; we poll status/fetch.
 */
import type { ChannelDescriptor, Credential, PublishRequest, PublishResult } from "../types";
import { ProviderError } from "../types";
import { tt } from "./client";
import { photoBody, photoDraftBody, videoBody, videoDraftBody } from "./bodies";
import { checkAgainstCreator, fetchCreatorInfo } from "./creator";
import { isDraft, type TikTokPostSettings } from "./post-fields";
import { rememberAttempt, resultFrom, type StatusBody } from "./reconcile";

export { clip, photoBody, videoBody } from "./bodies";
export type PublishOpts = { audited: boolean };

type Init = { path: string; body: { post_info?: { title?: string } } & Record<string, unknown> };

/** Direct posts re-read creator_info first: the account's options may have changed since the screen opened. */
async function buildInit(cred: Credential, req: PublishRequest, opts: PublishOpts): Promise<Init> {
  const s = (req.settings ?? {}) as TikTokPostSettings;
  const video = req.media.find((m) => m.mimeType.startsWith("video/"));
  if (isDraft(s)) return video ? { path: "/post/publish/inbox/video/init/", body: videoDraftBody(video) } : { path: "/post/publish/content/init/", body: photoDraftBody(req) };
  const privacy = checkAgainstCreator(await fetchCreatorInfo(cred), s, video, opts.audited);
  return video ? { path: "/post/publish/video/init/", body: videoBody(req, privacy, s, video) } : { path: "/post/publish/content/init/", body: photoBody(req, privacy, s) };
}

async function initPublish(cred: Credential, req: PublishRequest, opts: PublishOpts): Promise<{ publishId: string; photo: boolean }> {
  const init = await buildInit(cred, req, opts);
  const photo = !req.media.some((m) => m.mimeType.startsWith("video/"));
  const attempt = { startedAt: Date.now(), title: init.body.post_info?.title ?? "", photo };
  rememberAttempt(req.idempotencyKey, attempt);
  const r = await tt<{ data?: { publish_id?: string } }>(init.path, cred.accessToken, init.body);
  const publishId = r.data?.publish_id;
  if (!publishId) throw new ProviderError("TikTok returned no publish id", { category: "unknown", ambiguous: true });
  rememberAttempt(req.idempotencyKey, { ...attempt, publishId });
  return { publishId, photo };
}

/** SEND_TO_USER_INBOX is the end state of a draft: TikTok has notified the creator to finish it. */
export async function publish(cred: Credential, channel: ChannelDescriptor, req: PublishRequest, opts: PublishOpts): Promise<PublishResult> {
  const { publishId, photo } = await initPublish(cred, req, opts);
  for (let i = 0; i < 30; i++) {
    const st = await tt<StatusBody>("/post/publish/status/fetch/", cred.accessToken, { publish_id: publishId });
    const status = st.data?.status;
    if (status === "PUBLISH_COMPLETE" || status === "SEND_TO_USER_INBOX") return resultFrom(st, publishId, channel.handle, photo);
    if (status === "FAILED") throw new ProviderError(`TikTok rejected the post (${st.data?.fail_reason ?? "unknown"})`, { category: "validation", providerCode: st.data?.fail_reason });
    await new Promise((r) => setTimeout(r, 10_000));
  }
  throw new ProviderError("TikTok publish is still processing", { category: "temporary", ambiguous: true });
}
