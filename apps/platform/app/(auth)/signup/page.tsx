import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { isSelfHosted } from "@/lib/deployment";
import { installOrganization } from "@/lib/self-hosted/install";
import { AuthForm } from "@/components/auth-form";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "Create account" };

/** On a self-hosted install the subtitle says what sign-up means here, instead of offering a trial. */
async function selfHostedNote(): Promise<string | undefined> {
  if (!isSelfHosted()) return undefined;
  const org = await installOrganization();
  return org ? `This install belongs to ${org.name}. Sign up with the address that was invited.` : "This is a self-hosted RocketEase. The first account you create claims the install.";
}

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  if (await getSession()) redirect(safeNext(typeof next === "string" ? next : null));
  const note = await selfHostedNote();
  return (
    <Suspense>
      <AuthForm mode="signup" note={note} />
    </Suspense>
  );
}
