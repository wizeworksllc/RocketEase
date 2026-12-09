import { expect, test, type Page } from "@playwright/test";
import { connectDemoNetwork, gotoReady, loadState, pageAs, waitForHydration } from "./helpers";

/** Dev-mode reloads (Fast Refresh) can wipe the form; re-open the tools and re-fill before each attempt. */
async function simulateUntilToast(page: Page, marker: string) {
  const tools = page.locator("details", { hasText: "Demo network tools" });
  // A NEWLY CONNECTED channel is `connecting`, and inboxChannels only returns
  // healthy/degraded ones — so the panel does not exist until the worker's
  // channel.sync promotes it. The inbox is server-rendered, so a plain wait sits on
  // a DOM that never re-fetches and can only ever time out. Reload until it lands,
  // the same way the ingestion assertion below already does.
  await expect
    .poll(async () => {
      if (await tools.isVisible().catch(() => false)) return true;
      await page.reload({ waitUntil: "domcontentloaded" }).catch(() => undefined);
      return tools.isVisible({ timeout: 5_000 }).catch(() => false);
    }, { timeout: 120_000, intervals: [2_000] })
    .toBe(true);
  for (let i = 0; i < 4; i++) {
    await waitForHydration(page);
    if (!(await tools.getAttribute("open").then((v) => v !== null))) await tools.locator("summary").click();
    const field = page.getByLabel("Simulated message");
    await expect(field).toBeVisible({ timeout: 30_000 });
    await field.fill(marker);
    await page.getByRole("button", { name: /simulate new dm/i }).click();
    if (await page.getByText(/incoming message simulated/i).first().isVisible({ timeout: 10_000 }).catch(() => false)) return;
  }
  await expect(page.getByText(/incoming message simulated/i).first()).toBeVisible();
}

test.describe("inbox", () => {
  test("simulated inbound DM appears in the queue", async ({ browser }) => {
    test.slow();
    const { userA } = loadState();
    const page = await pageAs(browser, userA);
    await connectDemoNetwork(page, userA.workspaceId);
    await gotoReady(page, `/app/${userA.workspaceId}/inbox`);
    const marker = `E2E hello ${Date.now()}`;
    await simulateUntilToast(page, marker);
    // Ingestion goes webhook receipt → worker → conversation; poll the page until it lands.
    await expect
      .poll(async () => {
        await page.reload({ waitUntil: "domcontentloaded" }).catch(() => undefined);
        return page.getByText(marker, { exact: false }).first().isVisible({ timeout: 5_000 }).catch(() => false);
      }, { timeout: 60_000, intervals: [2_000] })
      .toBe(true);
    await page.getByText(marker, { exact: false }).first().click();
    await page.waitForURL(/\/inbox\/[^/]+/, { timeout: 60_000 });
    await waitForHydration(page);
    await expect(page.getByText(marker, { exact: false }).first()).toBeVisible({ timeout: 30_000 });
    await page.context().close();
  });
});
