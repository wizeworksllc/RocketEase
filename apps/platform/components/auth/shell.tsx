"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Alert, AlertContent } from "@wizeworks/silicaui-react";
import { withNext } from "@/lib/go-next";

/** `note` replaces the subtitle — a self-hosted install has no trial to offer. */
export function AuthHeading({ mode, note }: { mode: "login" | "signup"; note?: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
      <p className="mt-1.5 text-sm text-secondary">{note ?? (mode === "signup" ? "Start your free 14-day trial. No credit card required." : "Log in to your RocketEase account.")}</p>
    </div>
  );
}

export function AuthSwitch({ mode }: { mode: "login" | "signup" }) {
  const next = useSearchParams().get("next");
  return (
    <p className="text-center text-sm text-secondary">
      {mode === "signup" ? "Already have an account? " : "Don't have an account? "}
      <Link href={withNext(mode === "signup" ? "/login" : "/signup", next)} className="inline-block py-1 font-semibold text-base-content underline-offset-2 hover:underline">{mode === "signup" ? "Log in" : "Sign up"}</Link>
    </p>
  );
}

export function OrDivider() {
  return (
    <div className="flex items-center gap-3 text-xs text-secondary" aria-hidden="true"><span className="h-px flex-1 bg-base-300" />or<span className="h-px flex-1 bg-base-300" /></div>
  );
}

export function AuthError({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <Alert color="error" role="alert">
      <AlertContent>{error}</AlertContent>
    </Alert>
  );
}
