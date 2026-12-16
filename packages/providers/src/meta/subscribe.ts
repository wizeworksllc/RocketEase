/*
 * Webhooks reach us only for Pages subscribed to the app (Graph API
 * "Page Subscribed Apps", needs pages_manage_metadata). Instagram events ride on
 * the linked Page, whose token answers /me with the Page itself.
 */
import type { ChannelDescriptor, Credential, ProviderConfig } from "../types";
import { ProviderError } from "../types";
import { graph } from "./graph";

/** The Page fields metaInboxItemsFromWebhook handles. */
export const PAGE_FIELDS = ["feed", "mention", "messages"] as const;

export async function subscribePageWebhooks(cfg: ProviderConfig, cred: Credential, ch: ChannelDescriptor): Promise<void> {
  const token = ch.channelToken ?? cred.accessToken;
  const pageId = ch.kind === "facebook_page" ? ch.remoteId : (await graph<{ id: string }>("/me", cfg, token, { params: { fields: "id" } })).id;
  const r = await graph<{ success?: boolean }>(`/${pageId}/subscribed_apps`, cfg, token, { method: "POST", params: { subscribed_fields: PAGE_FIELDS.join(",") } });
  if (!r.success) throw new ProviderError("Meta did not confirm the webhook subscription.", { category: "unknown" });
}
