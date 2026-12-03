import { Suspense } from "react";
import type { Metadata } from "next";
import { ResetForm } from "@/components/auth/reset-form";

export const metadata: Metadata = { title: "Reset password" };

/** Signed-out on purpose: a person who forgot their password has no session to show. */
export default function Page() {
  return (
    <Suspense>
      <ResetForm />
    </Suspense>
  );
}
