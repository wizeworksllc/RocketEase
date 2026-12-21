import { expect, test, type Page } from "@playwright/test";
import { AppState, BASE, MCP, callTool, connectApp, expectCutOff, openConsent, returnedTo, startSignIn, tokenCall } from "./oauth-helpers";
import { PASSWORD, gotoReady, signupAndOnboard, submitUntilUrl, uniqueEmail, waitForHydration } from "./helpers";

/*
 * AI apps sign in over MCP (docs/api.md): the official SDK client starts from the
 * bare address and goes through the real sign-in and consent pages. Its own user,
 * because the last test resets the password.
 */
test.describe.configure({ mode: "serial" });

const MAILPIT = process.env.E2E_MAILPIT_URL ?? "http://localhost:5026";
const email = uniqueEmail("mcp");
const FIRST = "E2E MCP First";
const SECOND = "E2E MCP Second";
let page: Page;
let firstId: string;

test.beforeAll(async ({ browser }) => {
  test.setTimeout(300_000);
  page = await (await browser.newContext({ baseURL: BASE })).newPage();
  firstId = await signupAndOnboard(page, { name: "E2E MCP", email, password: PASSWORD, organizationName: "E2E MCP Org", workspaceName: FIRST });
  await gotoReady(page, "/onboarding/workspace");
  await submitUntilUrl(page, () => page.locator("#name").fill(SECOND), /create workspace/i, /\/app\/(?!$)[^/]+\//);
});
test.afterAll(() => page.context().close());

const box = (name: string | RegExp) => page.getByRole("checkbox", { name });

test("a 401 names the sign-in, and both metadata addresses answer", async () => {
  const res = await fetch(MCP, { method: "POST" });
  expect(res.status).toBe(401);
  const meta = /resource_metadata="([^"]+)"/.exec(res.headers.get("www-authenticate") ?? "")![1];
  const resource = await (await fetch(meta)).json();
  expect(resource.resource).toBe(MCP.href);
  const server = await (await fetch(new URL("/.well-known/oauth-authorization-server/api/auth", BASE))).json();
  expect(server).toMatchObject({ issuer: resource.authorization_servers[0], client_id_metadata_document_supported: true, code_challenge_methods_supported: ["S256"] });
});

test("signed out, a person signs in, picks a workspace that is not the default, and the app works there only", async ({ browser }) => {
  const app = new AppState("E2E Signed Out");
  const transport = await startSignIn(app);
  const fresh = await (await browser.newContext({ baseURL: BASE })).newPage();
  await gotoReady(fresh, app.authorizeUrl!.href);
  await fresh.waitForURL(/\/login\?next=/);
  await submitUntilUrl(fresh, async () => {
    await fresh.locator("#email").fill(email);
    await fresh.locator("#password").fill(PASSWORD);
  }, /log in/i, /\/connect-app/);
  await waitForHydration(fresh);
  await fresh.getByRole("checkbox", { name: FIRST }).setChecked(true);
  await fresh.getByRole("checkbox", { name: SECOND }).setChecked(false);
  const back = await returnedTo(fresh, () => fresh.getByRole("button", { name: "Allow" }).click());
  await transport.finishAuth(back.searchParams.get("code")!);
  await fresh.context().close();

  const list = JSON.parse((await callTool(app, "list_workspaces")).text);
  expect(list.workspaces.map((w: { name: string }) => w.name)).toEqual([FIRST]);
  expect(list.scopes).not.toContain("content.publish");
  expect(JSON.parse((await callTool(app, "get_capabilities")).text).workspace.id).toBe(firstId);
  const other = await callTool(app, "get_capabilities", { workspace: SECOND });
  expect(other.isError).toBe(true);
});

test("with two workspaces the app must say which one", async () => {
  const { app } = await connectApp(page, "E2E Two", async () => {
    await box(FIRST).setChecked(true);
    await box(SECOND).setChecked(true);
  });
  const vague = await callTool(app, "list_channels");
  expect(vague.isError).toBe(true);
  expect(vague.text).toContain(FIRST);
  expect((await callTool(app, "list_channels", { workspace: SECOND })).isError).toBe(false);
});

test("a refresh gives a new token, a used code and a wrong verifier give nothing", async () => {
  const { app, code } = await connectApp(page, "E2E Refresh");
  const client_id = app.client!.client_id;
  const before = app.saved!;
  expect(before.refresh_token).toBeTruthy();
  const res = await tokenCall({ grant_type: "refresh_token", refresh_token: before.refresh_token!, client_id });
  expect(res.status).toBe(200);
  app.saved = await res.json();
  expect(app.saved!.access_token).not.toBe(before.access_token);
  expect((await callTool(app, "list_channels")).isError).toBe(false);

  const again = new AppState("E2E Verifier");
  await startSignIn(again);
  await openConsent(page, again);
  const back = await returnedTo(page, () => page.getByRole("button", { name: "Allow" }).click());
  const exchange = { grant_type: "authorization_code", redirect_uri: again.redirectUrl, client_id: again.client!.client_id, code: back.searchParams.get("code")! };
  expect((await tokenCall({ ...exchange, code_verifier: "w".repeat(64) })).ok).toBe(false);

  const reuse = await tokenCall({ grant_type: "authorization_code", redirect_uri: app.redirectUrl, client_id, code, code_verifier: app.verifier });
  expect(reuse.ok).toBe(false);
});

test("Cancel tells the app, and a changed link opens nothing", async () => {
  const app = new AppState("E2E Denied");
  await startSignIn(app);
  await openConsent(page, app);
  const forged = page.url().replace(/client_id=[^&]+/, "client_id=someone-else");
  const back = await returnedTo(page, () => page.getByRole("button", { name: "Cancel" }).click());
  expect(back.searchParams.get("error")).toBe("access_denied");
  expect(back.searchParams.get("code")).toBeNull();
  await gotoReady(page, forged);
  await expect(page.getByRole("heading", { name: "This request is too old" })).toBeVisible();
});

test("ending an app in Settings stops it at once, and connecting again asks again", async () => {
  const { app } = await connectApp(page, "E2E Ended");
  await gotoReady(page, `/app/${firstId}/settings/ai-apps`);
  const row = page.getByRole("row").filter({ hasText: "E2E Ended" });
  await row.getByRole("button", { name: "End E2E Ended" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "End" }).click();
  await expect(row).toHaveCount(0, { timeout: 30_000 });
  await expectCutOff(app.saved!.access_token);
  expect((await tokenCall({ grant_type: "refresh_token", refresh_token: app.saved!.refresh_token!, client_id: app.client!.client_id })).ok).toBe(false);
  await gotoReady(page, app.authorizeUrl!.href);
  await expect(page.getByRole("heading", { name: /Allow E2E Ended/ })).toBeVisible({ timeout: 60_000 });
});

test("a password reset ends every app and signs the person out", async () => {
  const { app } = await connectApp(page, "E2E Reset");
  const post = (path: string, body: unknown) => fetch(new URL(`/api/auth/${path}`, BASE), { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  expect((await post("request-password-reset", { email, redirectTo: "/reset-password" })).ok).toBe(true);
  let token = "";
  await expect.poll(async () => {
    const found = await (await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}" subject:password`)}`)).json();
    if (!found.messages?.length) return "";
    const mail = await (await fetch(`${MAILPIT}/api/v1/message/${found.messages[0].ID}`)).json();
    token = /reset-password\/([A-Za-z0-9_-]+)/.exec(mail.Text + mail.HTML)?.[1] ?? "";
    return token;
  }, { timeout: 45_000 }).not.toBe("");
  expect((await post("reset-password", { token, newPassword: `${PASSWORD}-2` })).ok).toBe(true);
  await expectCutOff(app.saved!.access_token);
  expect((await tokenCall({ grant_type: "refresh_token", refresh_token: app.saved!.refresh_token!, client_id: app.client!.client_id })).ok).toBe(false);
});
