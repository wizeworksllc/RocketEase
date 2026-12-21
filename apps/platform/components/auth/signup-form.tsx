"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Checkbox, Input, Label, PasswordInput } from "@wizeworks/silicaui-react";
import { authClient } from "@/lib/auth-client";
import { AuthError, AuthHeading, AuthSwitch } from "./shell";
import { SocialButtons } from "./social-buttons";
import { safeNext } from "@/lib/safe-next";
import { goNext } from "@/lib/go-next";

/** Legal pages live on the marketing site; a new tab keeps the form filled in. */
const LEGAL = "https://rocketease.com";

/** Sign-up card (auth mockup): name, work email, password, terms consent, optional product updates. */
export function SignupForm({ note }: { note?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const [error, setError] = useState<string | null>(null);
  const [mustAgree, setMustAgree] = useState(false);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const fd = new FormData(e.currentTarget);
    setMustAgree(fd.get("agree") !== "on");
    if (fd.get("agree") !== "on") return;
    setPending(true);
    const res = await authClient.signUp.email({
      name: String(fd.get("name") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      password: String(fd.get("password") ?? ""),
    });
    setPending(false);
    if (res.error) return setError(res.error.message ?? "Something went wrong. Try again.");
    if (fd.get("updates") === "on") window.localStorage?.setItem("rke:product-updates", "1");
    goNext(router, next);
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <AuthHeading mode="signup" note={note} />
      <SocialButtons mode="signup" />
      <AuthError error={error} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="name">Full name</Label>
        <Input id="name" name="name" autoComplete="name" placeholder="Alex Johnson" required autoFocus />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Work email</Label>
        <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" placeholder="alex@company.com" defaultValue={params.get("email") ?? undefined} required />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <PasswordInput id="password" name="password" autoComplete="new-password" minLength={10} required />
        <p className="text-xs text-secondary">At least 10 characters.</p>
      </div>
      <div className="flex flex-col gap-2 text-sm">
        <label className="flex items-start gap-2"><Checkbox className="mt-0.5" name="agree" aria-label="I agree to the Terms of Service and Privacy Policy" /><span>I agree to the <a href={`${LEGAL}/terms`} target="_blank" rel="noreferrer" className="underline underline-offset-2">Terms of Service</a> and <a href={`${LEGAL}/privacy`} target="_blank" rel="noreferrer" className="underline underline-offset-2">Privacy Policy</a></span></label>
        {mustAgree && <p className="text-sm text-error" role="alert">Tick the box to agree before you continue.</p>}
        <label className="flex items-start gap-2 text-secondary"><Checkbox className="mt-0.5" name="updates" /><span>Send me product updates and tips</span></label>
      </div>
      <Button type="submit" color="primary" size="lg" block loading={pending}>Create account</Button>
      <AuthSwitch mode="signup" />
    </form>
  );
}
