"use client";

import { useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { GOOGLE_CLIENT_ID, authClient } from "@/lib/auth-client";
import { goNext } from "@/lib/go-next";
import { safeNext } from "@/lib/safe-next";

/** Google One Tap: auto sign-in prompt. Renders nothing; no-op without NEXT_PUBLIC_GOOGLE_CLIENT_ID. */
export function GoogleOneTap({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const started = useRef(false);
  useEffect(() => {
    // StrictMode runs effects twice; a second prompt() would abort the first FedCM request.
    if (!GOOGLE_CLIENT_ID || started.current) return;
    started.current = true;
    const client = authClient as unknown as { oneTap?: (o: Record<string, unknown>) => Promise<void> };
    client.oneTap?.({
      context: mode === "signup" ? "signup" : "signin",
      callbackURL: next,
      fetchOptions: { onSuccess: () => goNext(router, next) },
      onPromptNotification: () => {}, // dismissed/skipped: the buttons remain
    }).catch(() => {});
  }, [mode, next, router]);
  return null;
}
