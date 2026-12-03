"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Alert, AlertContent, Button } from "@wizeworks/silicaui-react";
import { deleteDraft } from "@/lib/actions/content";
import type { TemplateRow } from "@/lib/actions/templates";
import { workspacePath } from "@/lib/nav";
import { ConfirmDialog } from "../confirm-dialog";
import { DestinationPanel } from "./destination-panel";
import { LivePreview } from "./live-preview";
import { MediaPicker } from "./media-picker";
import { PrimaryContent } from "./primary-content";
import { TemplateDialog } from "./template-dialog";
import type { Approval, ComposerAsset, ComposerChannel, ComposerItem, ComposerMusic, ResumeItem, Reviewer } from "./types";
import { PickUp } from "./pick-up";
import { useComposer, type Utm } from "./use-composer";
import { TrashIcon } from "@rocketease/ui/icons";
import { tzLabel } from "@/lib/time";

export type { ComposerAsset, ComposerChannel, ComposerItem } from "./types";

export type ComposerProps = { workspaceId: string; timezone: string; item: ComposerItem; channels: ComposerChannel[]; assets: ComposerAsset[]; canPublish: boolean; approval: Approval; reviewers: Reviewer[]; templates: TemplateRow[];
  /** Workspace UTM defaults (Settings → Tracking) used to pre-fill new drafts. */
  tracking: Utm;
  /** Null when the music beta is off for this organization. */
  music: ComposerMusic | null;
  /** Recent drafts and failed posts, shown only on a new post. */
  resume: ResumeItem[] };

// Each label names what pressing it does. "Review & schedule" did not: it wrote
// the schedule straight away, and the word order promised a checkpoint first.
const LABEL = { now: "Publish now", draft: "Save as draft", review: "Request approval →", schedule: "Schedule →" } as const;

/** "YYYY-MM-DDTHH:mm" already in the workspace zone → "Sat, Dec 5, 6:00 AM". */
const localLabel = (v: string) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(`${v}:00Z`));

/** A draft is still being created; only a scheduled or sent post is being edited. */
const composerTitle = (item: ComposerItem) => (item.saved && item.status !== "draft" ? "Edit post" : "Create post");

function Heading({ item, timezone }: { item: ComposerItem; timezone: string }) {
  const title = composerTitle(item);
  const note = item.status === "scheduled" && item.scheduledAtLocal
    ? `Scheduled for ${localLabel(item.scheduledAtLocal)} (${tzLabel(timezone)}). Change anything, then press Update schedule.`
    : "Build, customize, and publish content across your social channels.";
  return <div><h1 className="app-title">{title}</h1><p className="mt-1 text-base text-secondary">{note}</p></div>;
}

export function Composer(props: ComposerProps) {
  const { workspaceId, timezone, item, channels, assets, canPublish, approval, reviewers, templates, tracking, music, resume } = props;
  const s = useComposer({ workspaceId, timezone, item, channels, assets, approval, tracking });
  const [picker, setPicker] = useState(false);
  const [deleting, startDelete] = useTransition();
  const onDelete = () => startDelete(async () => { await deleteDraft(workspaceId, item.id); s.router.push(workspacePath(workspaceId, "posts")); });

  return (
    <div className="mx-auto w-full max-w-360 px-6 py-5 lg:px-8">
      <nav className="text-sm text-secondary" aria-label="Breadcrumb"><Link href={workspacePath(workspaceId, "posts")} className="inline-block py-1 hover:underline">Posts</Link> <span className="mx-1">›</span> <span className="text-base-content">{composerTitle(item)}</span></nav>
      <div className="mt-2 flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <Heading item={item} timezone={timezone} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-secondary" aria-live="polite">{s.save.saving ? "Saving…" : s.save.error ?? (s.save.savedAt ? "Draft saved" : s.isSaved ? "" : "Not saved yet")}</span>
          <TemplateDialog workspaceId={workspaceId} itemId={item.id} templates={templates} canEdit beforeSave={s.isSaved ? undefined : s.persist} trigger={<Button variant="outline" color="neutral">Templates</Button>} />
          <Button variant="outline" color="neutral" onClick={() => s.submit("draft")} disabled={s.pending}>Save draft</Button>
          {s.isSaved && <ConfirmDialog trigger={<Button variant="outline" color="neutral" shape="square" aria-label="Delete draft" disabled={deleting}><TrashIcon /></Button>} title="Delete this draft?" description="The draft and its per-channel variants are removed." confirmLabel="Delete" onConfirm={onDelete} />}
          <Button color="primary" onClick={() => s.submit(s.method)} loading={s.pending} disabled={(s.method !== "review" && !canPublish) || s.selected.length === 0 || (s.method === "schedule" && (!s.date || !s.time))}>{s.method === "schedule" && item.status === "scheduled" ? "Update schedule →" : LABEL[s.method]}</Button>
        </div>
      </div>
      {s.submitError && (<Alert color="error" role="alert" className="mt-4"><AlertContent>{s.submitError}</AlertContent></Alert>)}
      {!item.saved && !s.isSaved && <PickUp workspaceId={workspaceId} items={resume} timezone={timezone} />}
      {item.approvalState === "changes_requested" && (<Alert color="warning" className="mt-4"><AlertContent>Changes were requested on this post. Address them, then request approval again.</AlertContent></Alert>)}
      <div className="mt-6 grid gap-5 xl:grid-cols-[1fr_360px_260px] xl:items-start">
        <PrimaryContent s={s} channels={channels} workspaceId={workspaceId} itemId={item.id} music={music} onPickMedia={() => setPicker(true)} />
        <LivePreview s={s} channels={channels} />
        <DestinationPanel s={s} channels={channels} approval={approval} reviewers={reviewers} timezone={timezone} />
      </div>
      {picker && <MediaPicker assets={assets} selected={s.assetIds} onClose={() => setPicker(false)} onChange={s.setAssetIds} workspaceId={workspaceId} />}
    </div>
  );
}
