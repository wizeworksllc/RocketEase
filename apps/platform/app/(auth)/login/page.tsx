import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AuthForm } from "@/components/auth-form";
import { resumeAuthorize } from "@/lib/oauth/query";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Sign in" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function Page({ searchParams }: Props) {
  const sp = await searchParams;
  const signedIn = Boolean(await getSession());
  // An AI app sent the person here to sign in: afterwards its request carries on.
  const resume = resumeAuthorize(sp);
  if (resume) redirect(signedIn ? resume : `/login?next=${encodeURIComponent(resume)}`);
  if (signedIn) redirect(safeNext(typeof sp.next === "string" ? sp.next : null));
  return (
    <Suspense>
      <AuthForm mode="login" />
    </Suspense>
  );
}
