# Meta connections and Instagram direct messages

## Enabling a connection

The December 19 RocketEase submission is pending. It includes Facebook Messenger and six Threads permissions. It excludes Instagram direct messages and advertising. [Check the current decision](https://developers.facebook.com/apps/1488577546410666/app-review/). The testing dashboard and an administrator’s current grants do not establish approval for customers.

The platform reads two comma-separated server settings at startup. Configure only permissions approved for the corresponding app. Restart the platform and workers together when changing the settings.

| Setting | Required for a new connection | Additional permissions |
| --- | --- | --- |
| `META_APPROVED_SCOPES` | `pages_show_list` | Add the approved Page permissions individually. Instagram also requires `instagram_basic`. Messenger uses `pages_messaging`. Instagram DMs use `instagram_manage_messages` and need their own approval. |
| `THREADS_APPROVED_SCOPES` | `threads_basic` | Add the approved publishing, reply, insights and search permissions individually. Managing replies requires reading them. |

Empty settings pause new connections and reconnections, including from onboarding and direct links. Existing connections, token refresh, incoming webhooks and data deletion remain available. Unknown permissions, advertising scopes and extra scopes from a request are excluded. The settings are a manual record of approval. The application does not query the Meta review dashboard at runtime.

Before rollout, check that Meta reviewers can still complete the submitted instructions. A deployment with empty settings also pauses consent in the reviewer workspace. Test the actual consent URL for a fresh connection and a reconnect. Never use a customer workspace to test pending permissions.

## Inbox behavior

Apply migration `0050_instagram_dm_removal` before updating the platform and worker. It adds a nullable removal marker. No historic connection or message is rewritten by the migration.

- A teammate with permission to handle conversations can select **Delete from workspace** and confirm. The workspace loses its message text and attachments. Other workspaces and Instagram retain their own copies. The [Graph message endpoint](https://developers.facebook.com/docs/graph-api/reference/message/) does not offer remote deletion.
- When Instagram sends a signed [message deletion event](https://developers.facebook.com/docs/graph-api/webhooks/reference/instagram/), RocketEase removes the text, attachments, moderation details and saved rule evaluation results in every matching workspace, including disconnected copies. Minimal identifiers and delivery metadata remain for deduplication and send limits.
- The removal marker prevents future imports from restoring a message. Keep the unsend receipt when changing webhook retention. A missing item in a [limited conversation result](https://developers.facebook.com/docs/graph-api/reference/message/) does not prove deletion.
- If delivery is uncertain, check the original thread before sending another reply. Instagram DMs with uncertain outcomes are reconciled against the same participant, timestamp and content. An unresolved send is not automatically repeated.

## Verification

1. In a disposable local PostgreSQL database named `instagram_test` on `127.0.0.1`, set `DATABASE_URL`, run `pnpm db:migrate`, then set `INSTAGRAM_TEST_DB=1` and run `pnpm --filter @rocketease/platform exec vitest run lib/engagement/instagram-removal.test.ts`.
2. Check the Instagram messages webhook subscription, linked Page, connected tools setting and the actual messaging grant on a designated test account. Use a separate sender and a unique text marker. Keep other conversations off camera.
3. Open the incoming DM, reply from RocketEase and confirm the sender received exactly one response. Delete one designated test message in RocketEase. Confirm that it remains on Instagram.
4. Send a second test message and unsend it from Instagram. Check the open thread, queue preview, search and a later sync. Keep the consent flow and both deletion cases in the [Instagram messaging review recording](https://developers.facebook.com/docs/messenger-platform/instagram/app-review/apps-for-other-businesses).
