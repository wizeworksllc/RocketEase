"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, AlertContent, Button, Input, Label, PasswordInput } from "@wizeworks/silicaui-react";
import { authClient } from "@/lib/auth-client";
import { AuthError } from "./shell";

const MIN = 10;

function Heading({ title, note }: { title: string; note: string }) {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <p className="mt-1.5 text-sm text-secondary">{note}</p>
    </div>
  );
}

const BackToLogin = () => (
  <p className="text-center text-sm text-secondary"><Link href="/login" className="inline-block py-1 font-semibold text-base-content underline-offset-2 hover:underline">Back to log in</Link></p>
);

/** Step 1: ask for the address. The answer is the same whether or not an account exists, so it leaks nothing. */
function RequestForm({ expired }: { expired: boolean }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const res = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: "/reset-password" });
    setPending(false);
    if (res.error) return setError(res.error.message ?? "Something went wrong. Try again.");
    setSent(true);
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-5">
        <Heading title="Check your email" note={`If ${email.trim()} has a RocketEase account, a link to set a new password is on its way. The link works for one hour.`} />
        <Button type="button" variant="outline" color="neutral" block onClick={() => setSent(false)}>Use a different address</Button>
        <BackToLogin />
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Heading title="Reset your password" note="Enter the email address you log in with. We send you a link to set a new password." />
      {expired && <Alert color="warning" role="alert"><AlertContent>That link has expired or was already used. Ask for a new one below.</AlertContent></Alert>}
      <AuthError error={error} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email address</Label>
        <Input id="email" type="email" autoComplete="username" inputMode="email" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
      </div>
      <Button type="submit" color="primary" size="lg" block loading={pending} disabled={!email.includes("@")}>Send reset link</Button>
      <BackToLogin />
    </form>
  );
}

/** Step 2: the link from the email lands here with a token; a new password signs every device out. */
function SetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const mismatch = confirm.length > 0 && confirm !== password;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const res = await authClient.resetPassword({ newPassword: password, token });
    setPending(false);
    if (res.error) return setError(res.error.message ?? "Something went wrong. Ask for a new link and try again.");
    router.replace("/login?reset=1");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <Heading title="Set a new password" note={`At least ${MIN} characters. You use it the next time you log in.`} />
      <AuthError error={error} />
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="new-password">New password</Label>
        <PasswordInput id="new-password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="confirm-password">Type it again</Label>
        <PasswordInput id="confirm-password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        {mismatch && <p className="text-sm text-error">The two passwords are not the same.</p>}
      </div>
      <Button type="submit" color="primary" size="lg" block loading={pending} disabled={password.length < MIN || password !== confirm}>Save new password</Button>
      <BackToLogin />
    </form>
  );
}

export function ResetForm() {
  const params = useSearchParams();
  const token = params.get("token");
  return token ? <SetForm token={token} /> : <RequestForm expired={params.get("error") === "INVALID_TOKEN"} />;
}
