import { expect, test, type Page } from "@playwright/test";
import { gotoReady, loadState, pageAs } from "./helpers";

/*
 * The Content-Security-Policy must not break a screen. Every route a person can
 * reach from the sidebar is opened signed in; any blocked script, style, image,
 * frame or request fails the test with the directive and the address it blocked.
 */
const ROUTES = ["home", "calendar", "grid", "create", "content", "inbox", "approvals", "campaigns", "analytics", "reports", "brand", "accounts", "team", "audit", "notifications", "settings/general"];

function recordViolations(page: Page) {
  const seen: string[] = [];
  page.on("console", (m) => {
    if (/content security policy|refused to (load|execute|apply|connect|frame)/i.test(m.text())) seen.push(`${new URL(page.url()).pathname}: ${m.text()}`);
  });
  return seen;
}

test.describe("content security policy", () => {
  test("every answer carries a nonce policy, and Next.js stamps that nonce on its scripts", async ({ page }) => {
    const res = await page.goto("/login");
    const csp = res?.headers()["content-security-policy"] ?? "";
    const nonce = /'nonce-([^']+)'/.exec(csp)?.[1];
    expect(nonce, csp).toBeTruthy();
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).toContain("object-src 'none'");
    expect(res?.headers()["x-content-type-options"]).toBe("nosniff");
    const scripts = await page.locator("script").evaluateAll((els) => els.map((s) => (s as HTMLScriptElement).nonce));
    expect(scripts.length).toBeGreaterThan(0);
    expect(scripts.every((n) => n === nonce)).toBe(true);
  });

  test("the sign-in pages break nothing", async ({ page }) => {
    const seen = recordViolations(page);
    for (const path of ["/login", "/signup"]) await gotoReady(page, path);
    expect(seen).toEqual([]);
  });

  test("GA4 Connect can follow an external redirect with form-action self", async ({ browser }) => {
    test.skip(!process.env.GA4_CLIENT_ID, "Set GA4_CLIENT_ID to a placeholder to enable the GA4 card.");
    const { userA } = loadState();
    const page = await pageAs(browser, userA);
    try {
      await gotoReady(page, `/app/${userA.workspaceId}/settings/tracking`);
      // Same test server, different origin. Never create a source or visit Google.
      const destination = new URL("/api/health", page.url());
      destination.hostname = destination.hostname === "localhost" ? "127.0.0.1" : "localhost";
      const starts: URL[] = [];
      await page.route("**/api/tracking/ga4/start**", async (route) => {
        starts.push(new URL(route.request().url()));
        await route.fulfill({ status: 307, headers: { location: destination.href } });
      });
      await page.locator("#ga4-field").fill("401234567");
      await page.locator('form[action="/api/tracking/ga4/start"] button[type="submit"]').click();
      await expect(page).toHaveURL(destination.href);
      expect(starts).toHaveLength(1);
      expect(Object.fromEntries(starts[0].searchParams)).toEqual({ workspaceId: userA.workspaceId, propertyId: "401234567" });
    } finally {
      await page.context().close();
    }
  });

  test("no workspace screen breaks", async ({ browser }) => {
    const { userA } = loadState();
    const page = await pageAs(browser, userA);
    const seen = recordViolations(page);
    for (const route of ROUTES) await gotoReady(page, `/app/${userA.workspaceId}/${route}`);
    expect(seen).toEqual([]);
    await page.context().close();
  });
});
