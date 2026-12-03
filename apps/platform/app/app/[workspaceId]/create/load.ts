import "server-only";
import { randomUUID } from "node:crypto";
import { notStockPortrait } from "@/lib/ugc/stock-filter";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import type { ComposerAsset, ComposerChannel, ComposerItem, ComposerProps } from "@/components/composer";
import { db } from "@/db";
import { workspace as workspaceTable } from "@/db/schema/app";
import { asset, assetRendition } from "@/db/schema/assets";
import { user } from "@/db/schema/auth";
import { contentItem, postVariant } from "@/db/schema/content";
import { approvalRequirement, reviewerOptions } from "@/lib/actions/approvals";
import { latestReviewNotes } from "@/lib/approvals/notes";
import { createFromTemplate, listTemplates } from "@/lib/actions/templates";
import { readTracking } from "@/lib/actions/settings/catalog";
import { publishableChannels } from "@/lib/content";
import { hasCapability, type WorkspaceContext } from "@/lib/session";
import { presignGet } from "@/lib/storage";
import { utcToZonedInput } from "@/lib/time";
import { fallbackTitle } from "@/lib/content-title";
import { resumeItems } from "./resume";
import { workspacePath } from "@/lib/nav";
import { hasFeature } from "@/lib/features";
import { musicCatalog } from "@/lib/music";
import { musicCredits } from "@/lib/music/credits";
import type { ComposerMusic } from "@/components/composer/types";

export type CreateSearch = { item?: string; asset?: string; error?: string; text?: string; template?: string };
export type ComposerLoad = { kind: "no_capability" } | { kind: "no_channels" } | { kind: "redirect"; to: string } | { kind: "ready"; props: ComposerProps };

/** Shared by the desktop composer and mobile quick compose. `base` is the page segment to land on. */
export async function loadComposer(ctx: WorkspaceContext, sp: CreateSearch, base: "create" | "create/quick"): Promise<ComposerLoad> {
  const workspaceId = ctx.workspace.id;
  if (!hasCapability(ctx.workspace, "content.create") && !sp.item) return { kind: "no_capability" };
  const channels = await publishableChannels(workspaceId);
  if (channels.length === 0) return { kind: "no_channels" };

  // A template is a deliberate start, so it is saved at once; a blank post waits for its first change.
  if (!sp.item && sp.template) {
    const r = await createFromTemplate(workspaceId, sp.template);
    if (!("itemId" in r)) return { kind: "redirect", to: workspacePath(workspaceId, "home") };
    const extra = `${sp.asset ? `&asset=${sp.asset}` : ""}${sp.text ? `&text=${encodeURIComponent(sp.text)}` : ""}`;
    return { kind: "redirect", to: workspacePath(workspaceId, `${base}?item=${r.itemId}${extra}`) };
  }
  const assets = await loadAssets(workspaceId);
  const found = sp.item ? await loadItem(workspaceId, sp.item, sp, assets, ctx.workspace.timezone) : null;
  if (found && "redirect" in found) return { kind: "redirect", to: found.redirect };
  const initial = found ?? newItem(sp, assets, ctx.workspace.timezone);
  const resume = initial.saved ? [] : await resumeItems(workspaceId, assets);

  const channelRows: ComposerChannel[] = channels.map((c) => ({ id: c.id, provider: c.provider, network: c.network, kind: c.kind, name: c.name, handle: c.handle, avatarUrl: c.avatarUrl, status: c.status, formats: c.capabilities.formats, textMax: c.capabilities.limits.textMaxChars ?? null, hashtagsMax: c.capabilities.limits.hashtagsMax ?? null, firstComment: Boolean(c.capabilities.limits.firstComment), links: c.capabilities.limits.links ?? "inline", disclosure: c.capabilities.disclosure ?? "caption", disclosureReason: c.capabilities.reasons?.disclosure ?? null }));
  const [approval, reviewerRows, templates, ws] = await Promise.all([approvalRequirement(workspaceId, initial.id), reviewerOptions(workspaceId), listTemplates(workspaceId), db.select({ settings: workspaceTable.settings }).from(workspaceTable).where(eq(workspaceTable.id, workspaceId))]);
  const t = readTracking(ws[0]?.settings ?? {});
  const names = reviewerRows.length ? await db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, reviewerRows.map((r) => r.userId))) : [];
  const reviewers = reviewerRows.filter((r) => r.userId !== ctx.session.user.id).map((r) => ({ userId: r.userId, name: names.find((n) => n.id === r.userId)?.name ?? "Member", role: r.role }));
  const canPublish = hasCapability(ctx.workspace, "content.publish") || ctx.workspace.role === "creator";
  const tracking = { source: t.utmSource, medium: t.utmMedium, campaign: t.utmCampaign };
  const music = await musicFor(ctx.workspace.organizationId);
  return { kind: "ready", props: { workspaceId, timezone: ctx.workspace.timezone, item: initial, channels: channelRows, assets, canPublish, approval, reviewers, templates, tracking, music, resume } };
}

type Search = Pick<CreateSearch, "asset" | "text">;
const pickAsset = (sp: Search, assets: ComposerAsset[]) => (sp.asset && assets.some((a) => a.id === sp.asset) ? [sp.asset] : []);

/** A post opened in Create but not saved: it has an id, and no row until its first change. */
function newItem(sp: Search, assets: ComposerAsset[], timeZone: string): ComposerItem {
  return {
    id: randomUUID(), saved: false, title: fallbackTitle({ timeZone }), createdAt: new Date().toISOString(), status: "draft", approvalState: "not_required",
    sharedText: sp.text ?? "", sharedAssetIds: pickAsset(sp, assets), link: null, scheduledAtLocal: null, syntheticFlag: "none", syntheticNote: "", channelIds: [], variants: {},
  };
}

async function loadItem(workspaceId: string, id: string, sp: Search, assets: ComposerAsset[], timeZone: string): Promise<ComposerItem | { redirect: string }> {
  const item = await db.query.contentItem.findFirst({ where: (c, { and, eq, isNull }) => and(eq(c.id, id), eq(c.workspaceId, workspaceId), isNull(c.deletedAt)) });
  if (!item) return { redirect: workspacePath(workspaceId, "posts") };
  if (["publishing", "published", "partially_published"].includes(item.status)) return { redirect: workspacePath(workspaceId, `posts/${item.id}`) };
  const variants = await db.select().from(postVariant).where(eq(postVariant.contentItemId, item.id));
  const reviewNote = item.approvalState === "changes_requested" ? ((await latestReviewNotes([item.id])).get(item.id) ?? null) : null;
  return {
    id: item.id, saved: true, title: item.title, createdAt: item.createdAt.toISOString(), status: item.status, approvalState: item.approvalState, reviewNote,
    sharedText: item.sharedText || (sp.text ?? ""),
    sharedAssetIds: item.sharedAssetIds.length === 0 ? pickAsset(sp, assets) : item.sharedAssetIds,
    link: item.link,
    scheduledAtLocal: item.scheduledAt ? utcToZonedInput(item.scheduledAt, timeZone) : null,
    syntheticFlag: item.syntheticMedia?.flag ?? "none",
    syntheticNote: item.syntheticMedia?.note ?? "",
    channelIds: variants.map((v) => v.channelId),
    variants: Object.fromEntries(variants.map((v) => [v.channelId, { format: v.format, textOverride: v.textOverride, assetIdsOverride: v.assetIdsOverride, firstComment: v.firstComment, linkOverride: v.linkOverride, settings: v.settings ?? {}, validation: v.validation?.issues ?? [] }])),
  };
}

async function musicFor(organizationId: string): Promise<ComposerMusic | null> {
  if (!(await hasFeature(organizationId, "music.library"))) return null;
  const c = musicCatalog();
  return { catalogLabel: c?.label ?? "Music", demo: c?.key === "mock", unavailable: c ? null : "The music library isn't set up on this server.", creditsPerPost: musicCredits() };
}

async function loadAssets(workspaceId: string): Promise<ComposerAsset[]> {
  const rows = await db.select().from(asset).where(and(eq(asset.workspaceId, workspaceId), isNull(asset.deletedAt), eq(asset.uploadStatus, "ready"), inArray(asset.kind, ["image", "video"]), notStockPortrait(workspaceId))).orderBy(desc(asset.createdAt)).limit(200);
  const rends = rows.length ? await db.select().from(assetRendition).where(and(inArray(assetRendition.assetId, rows.map((a) => a.id)), eq(assetRendition.kind, "thumb"))) : [];
  return Promise.all(
    rows.map(async (a) => {
      const t = rends.find((r) => r.assetId === a.id);
      return { id: a.id, kind: a.kind as "image" | "video", fileName: a.fileName, altText: a.altText, thumbUrl: t ? await presignGet(t.storageKey) : a.kind === "image" ? await presignGet(a.storageKey) : null, previewUrl: await presignGet(a.storageKey), scanClean: a.scanStatus === "clean", width: a.width, height: a.height, durationSeconds: a.durationSeconds };
    }),
  );
}
