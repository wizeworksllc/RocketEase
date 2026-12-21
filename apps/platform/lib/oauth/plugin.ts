import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { getOAuthProviderApi, oauthProvider } from "@better-auth/oauth-provider";
import type { BetterAuthPlugin } from "better-auth";
import { createAuthEndpoint, createAuthMiddleware } from "better-auth/api";
import { z } from "zod";
import { ACCESS_TOKEN_PREFIX, CONSENT_PAGE, GRANT_CLAIM, mcpResources, OAUTH_SCOPES, OFFLINE_SCOPE, REFRESH_TOKEN_PREFIX } from "./constants";
import { pendingGrantId } from "./grants";

const HOUR = 3600;

/** Routes we do not use: apps register themselves, and grants hold every consent. */
export const OAUTH_DISABLED_PATHS = [
  "introspect", "userinfo", "end-session", "public-client-prelogin", "public-client", "get-consent", "get-consents", "update-consent", "delete-consent",
  "create-client", "get-client", "get-clients", "update-client", "delete-client", "client/rotate-secret",
].map((p) => `/oauth2/${p}`).concat("/admin/oauth2/create-client", "/admin/oauth2/update-client", "/admin/oauth2/resources");

/** OAuth 2.1 for AI apps: PKCE, open registration, opaque tokens, and consent tied to a grant. */
export function oauthPlugin() {
  const resources = mcpResources();
  return oauthProvider({
    scopes: OAUTH_SCOPES,
    loginPage: "/login",
    consentPage: CONSENT_PAGE,
    // Opaque tokens: ending a connection works at once.
    disableJwtPlugin: true,
    grantTypes: ["authorization_code", "refresh_token"],
    allowDynamicClientRegistration: true,
    allowUnauthenticatedClientRegistration: true,
    clientRegistrationDefaultApplicationType: "infer",
    clientRegistrationDefaultResources: resources,
    resources: resources.map((identifier) => ({ identifier, name: "RocketEase MCP", allowedScopes: OAUTH_SCOPES })),
    resourceSeedMode: "merge",
    accessTokenExpiresIn: HOUR,
    refreshTokenExpiresIn: 30 * 24 * HOUR,
    clientPrivileges: () => false,
    postLogin: { page: CONSENT_PAGE, shouldRedirect: () => false, consentReferenceId: ({ session }) => pendingGrantId(session.id) },
    customAccessTokenClaims: ({ referenceId }) => (referenceId ? { [GRANT_CLAIM]: referenceId } : {}),
    prefix: { opaqueAccessToken: ACCESS_TOKEN_PREFIX, refreshToken: REFRESH_TOKEN_PREFIX },
    // Claude and other hosted assistants share a few addresses, so these limits are per many people.
    rateLimit: { token: { window: 60, max: 600 }, register: { window: 60, max: 60 }, authorize: { window: 60, max: 60 } },
  });
}

/** VS Code and ChatGPT name themselves by an HTTPS address instead of registering. The fetcher refuses private addresses. */
export const cimdPlugin = () => cimd({ fetchClientMetadataResource, metadataRevalidationInterval: "60m" });

/** Server only: the active access token's claims, or null. */
const verifyEndpoint = createAuthEndpoint("/rocketease/oauth-verify", { method: "POST", body: z.object({ token: z.string() }), metadata: { SERVER_ONLY: true } }, async (ctx) => {
  const opts = ctx.context.getPlugin("oauth-provider")?.options;
  if (!opts) return ctx.json(null);
  try {
    return ctx.json((await getOAuthProviderApi(ctx, opts).requireActiveAccessToken(ctx.body.token)) as Record<string, unknown>);
  } catch {
    return ctx.json(null);
  }
});

/** Every sign-in also asks for refresh tokens; many apps forget to and lose access after an hour. */
const offlineHook = {
  matcher: (ctx: { path?: string }) => ctx.path === "/oauth2/authorize",
  handler: createAuthMiddleware(async (ctx) => {
    const scope = typeof ctx.query?.scope === "string" ? ctx.query.scope : undefined;
    if (!scope || scope.split(" ").includes(OFFLINE_SCOPE)) return;
    return { context: { query: { ...ctx.query, scope: `${scope} ${OFFLINE_SCOPE}` } } };
  }),
};

export const grantPlugin = () => ({ id: "rocketease-oauth", endpoints: { rkeOAuthVerify: verifyEndpoint }, hooks: { before: [offlineHook] } }) satisfies BetterAuthPlugin;
