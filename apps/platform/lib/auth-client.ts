"use client";

import { createAuthClient } from "better-auth/react";
import { oneTapClient, organizationClient, twoFactorClient } from "better-auth/client/plugins";
import { ssoClient } from "@better-auth/sso/client";
import { withNext } from "./go-next";

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  plugins: [
    organizationClient(),
    twoFactorClient({ onTwoFactorRedirect: () => window.location.assign(withNext("/login/2fa", new URLSearchParams(window.location.search).get("next"))) }),
    ssoClient(),
    // maxAttempts 1: a re-prompt aborts the still-pending FedCM credentials.get() ("AbortError: signal is aborted").
    ...(GOOGLE_CLIENT_ID ? [oneTapClient({ clientId: GOOGLE_CLIENT_ID, context: "use", promptOptions: { maxAttempts: 1 } })] : []),
  ],
});

export const { useSession, signIn, signUp, signOut } = authClient;
