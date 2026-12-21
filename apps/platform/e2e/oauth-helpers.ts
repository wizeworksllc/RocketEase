import type { OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import type { OAuthClientInformationFull, OAuthTokens } from "@modelcontextprotocol/sdk/shared/auth.js";
import { expect, type Page } from "@playwright/test";
import { gotoReady, waitForHydration } from "./helpers";

export const BASE = process.env.E2E_BASE_URL ?? "http://localhost:5001";
export const MCP = new URL("/api/mcp", BASE);
/** Nobody listens here: the test reads the code from the address the browser is sent to. */
export const CALLBACK = "http://127.0.0.1:49152/callback";

/** What an AI app keeps. The official SDK drives everything else. */
export class AppState implements OAuthClientProvider {
  client?: OAuthClientInformationFull;
  saved?: OAuthTokens;
  verifier = "";
  authorizeUrl?: URL;
  constructor(readonly name: string) {}
  get redirectUrl() { return CALLBACK; }
  get clientMetadata() {
    return { client_name: this.name, redirect_uris: [CALLBACK], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none" };
  }
  clientInformation() { return this.client; }
  saveClientInformation(c: OAuthClientInformationFull) { this.client = c; }
  tokens() { return this.saved; }
  saveTokens(t: OAuthTokens) { this.saved = t; }
  redirectToAuthorization(url: URL) { this.authorizeUrl = url; }
  saveCodeVerifier(v: string) { this.verifier = v; }
  codeVerifier() { return this.verifier; }
}

export const transportOf = (app: AppState) => new StreamableHTTPClientTransport(MCP, { authProvider: app });
export const newClient = () => new Client({ name: "e2e", version: "0" });

/** Starts from the bare address, as a connector does. Leaves `app.authorizeUrl` for the browser. */
export async function startSignIn(app: AppState) {
  const transport = transportOf(app);
  await expect(newClient().connect(transport)).rejects.toThrow(/unauthorized/i);
  expect(app.authorizeUrl).toBeDefined();
  return transport;
}

/** Runs `act` and returns the address the browser is sent back to. */
export async function returnedTo(page: Page, act: () => Promise<unknown>): Promise<URL> {
  await page.route(`${CALLBACK}**`, (r) => r.fulfill({ status: 200, contentType: "text/html", body: "<p>back in the app</p>" }));
  await act();
  await page.waitForURL((u) => u.href.startsWith(CALLBACK), { timeout: 60_000 });
  return new URL(page.url());
}

export async function openConsent(page: Page, app: AppState) {
  await gotoReady(page, app.authorizeUrl!.href);
  await expect(page.getByRole("heading", { name: `Allow ${app.name} to work in RocketEase?` })).toBeVisible({ timeout: 60_000 });
  await waitForHydration(page);
}

/** The whole sign-in: bare address, consent page, tokens. `prepare` changes the boxes first. */
export async function connectApp(page: Page, name: string, prepare: (page: Page) => Promise<unknown> = async () => {}) {
  const app = new AppState(name);
  const transport = await startSignIn(app);
  await openConsent(page, app);
  await prepare(page);
  const back = await returnedTo(page, () => page.getByRole("button", { name: "Allow" }).click());
  const code = back.searchParams.get("code")!;
  expect(code).toBeTruthy();
  await transport.finishAuth(code);
  return { app, code };
}

/** One tool call on a fresh connection, as text. */
export async function callTool(app: AppState, name: string, args: Record<string, unknown> = {}) {
  const client = newClient();
  await client.connect(transportOf(app));
  try {
    const res = await client.callTool({ name, arguments: args });
    return { text: (res.content as { text: string }[])[0].text, isError: Boolean(res.isError) };
  } finally {
    await client.close();
  }
}

/** The app's token no longer opens the MCP server. */
export async function expectCutOff(token: string) {
  const res = await fetch(MCP, { method: "POST", headers: { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) });
  expect(res.status).toBe(401);
}

export const tokenCall = (body: Record<string, string>) => fetch(new URL("/api/auth/oauth2/token", BASE), { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body) });
