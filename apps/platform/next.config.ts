import type { NextConfig } from "next";

/** Node-only telemetry packages (OpenTelemetry, WizeLens): never bundled, and stubbed out of the edge compile (middleware) entirely. */
const NODE_ONLY = [
  "@opentelemetry/sdk-node",
  "@opentelemetry/sdk-trace-node",
  "@opentelemetry/exporter-trace-otlp-http",
  "@opentelemetry/instrumentation-http",
  "@opentelemetry/instrumentation-pg",
  "@opentelemetry/instrumentation",
  "@opentelemetry/resources",
  "@grpc/grpc-js",
  "@wizeworks/lens-node",
];

/*
 * Never bundle the Azure SDK. `generateBlobSASQueryParameters` authorises by
 * `credential instanceof StorageSharedKeyCredential`, so two bundled copies of
 * the package make a credential built by one fail the other's check — every
 * upload dies with "Invalid sharedKeyCredential, userDelegationKey or
 * accountName" while perfectly valid credentials sit in the environment.
 * Webpack produced exactly two copies. Externalising keeps one class identity.
 * Unlike NODE_ONLY these are NOT aliased away on edge; nothing there imports them.
 */
const NEVER_BUNDLE = ["@azure/storage-blob"];

/*
 * Version skew. DEPLOYMENT_ID (the release sha, a Docker build arg) stamps the
 * build: Next hard-navigates when a page move meets a newer build, and the
 * "new version" card compares NEXT_PUBLIC_RELEASE with /api/version
 * (lib/release.ts). Old Server Action ids still 404 — the card catches those.
 */
const deploymentId = process.env.DEPLOYMENT_ID;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // No "x-powered-by: Next.js": it tells a scanner which software to look up.
  poweredByHeader: false,
  output: "standalone",
  ...(deploymentId ? { deploymentId } : {}),
  env: { NEXT_PUBLIC_RELEASE: deploymentId ?? "" },
  transpilePackages: ["@rocketease/ui", "@rocketease/providers", "@rocketease/media", "@rocketease/mcp"],
  serverExternalPackages: [...NODE_ONLY, ...NEVER_BUNDLE],
  webpack(config, { nextRuntime }) {
    // @rocketease/mcp is NodeNext source: `./client.js` names `client.ts`.
    config.resolve.extensionAlias = { ...config.resolve.extensionAlias, ".js": [".ts", ".js"] };
    if (nextRuntime !== "nodejs") {
      config.resolve.alias = { ...config.resolve.alias, ...Object.fromEntries(NODE_ONLY.map((p) => [p, false])) };
    }
    return config;
  },
};

export default nextConfig;
