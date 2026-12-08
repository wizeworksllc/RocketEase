import { expect, test } from "@playwright/test";
import { clickUntilUrl, connectDemoNetwork, gotoReady, loadState, pageAs } from "./helpers";

/*
 * Reconnecting an account that is already here must keep it listed and finish with Done.
 * It used to park the connection in "selecting": the account vanished from the list and the
 * only way out was a discard that deletes the connection and, by cascade, its accounts.
 */
test.describe("reconnect", () => {
  test("keeps the account and finishes with Done", async ({ browser }) => {
    test.slow();
    const { userA } = loadState();
    const page = await pageAs(browser, userA);
    await connectDemoNetwork(page, userA.workspaceId);
    await gotoReady(page, `/app/${userA.workspaceId}/accounts`);
    const row = page.getByRole("listitem").filter({ hasText: "@demobrand" }).first();
    await clickUntilUrl(page, row.getByRole("link", { name: /^reconnect$/i }), /\/connect\/mock\/authorize/);
    await clickUntilUrl(page, page.getByRole("button", { name: "Allow" }), /\/accounts\/select\//);

    await expect(page.getByText("Already connected").first()).toBeVisible();
    await expect(page.getByRole("button", { name: /cancel and discard/i })).toHaveCount(0);
    await clickUntilUrl(page, page.getByRole("button", { name: /^done$/i }), /\/accounts\?connected=1/);

    await expect(page.getByText("@demobrand").first()).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("Connection in progress")).toHaveCount(0);
    await page.context().close();
  });
});
