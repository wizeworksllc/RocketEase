"use client";

import { useActionState, useEffect, useState } from "react";
import { Alert, AlertContent, Button, Checkbox, Input, Label, NativeSelect } from "@wizeworks/silicaui-react";
import { FolderIcon } from "@rocketease/ui/icons";
import { createOrganizationAndWorkspace, type OnboardingState } from "@/lib/actions/onboarding";
import { INDUSTRIES } from "@/lib/actions/settings/catalog";
import { StepIntro } from "./frame";
import { tzLabel } from "@/lib/time";

const COMMON_TIMEZONES = ["UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "America/Toronto", "America/Sao_Paulo", "Europe/London", "Europe/Paris", "Europe/Berlin", "Asia/Dubai", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney"];

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5"><Label htmlFor={id}>{label}</Label>{children}{error && <p className="text-xs text-error">{error}</p>}</div>
  );
}

/** Step 1 (onboarding mockup): organization + first workspace, type, industry, timezone. */
export function WorkspaceStep() {
  const [state, formAction, pending] = useActionState<OnboardingState, FormData>(createOrganizationAndWorkspace, {});
  const [tz, setTz] = useState("UTC");
  const [org, setOrg] = useState("");
  const [ws, setWs] = useState<string | null>(null); // null = follows the organization name
  const [agency, setAgency] = useState(false);
  const [kind, setKind] = useState<"client" | "brand">("client");
  const forClient = agency && kind === "client"; // a client workspace is named for the client, not the agency
  useEffect(() => { const guess = Intl.DateTimeFormat().resolvedOptions().timeZone; if (guess) setTz(guess); }, []);
  const zones = COMMON_TIMEZONES.includes(tz) ? COMMON_TIMEZONES : [tz, ...COMMON_TIMEZONES];
  return (
    <form action={formAction} className="flex flex-col gap-4">
      <StepIntro icon={<FolderIcon />} title="Let's create your workspace" copy="This will be the home for your team, content, and social growth." />
      {state.error && <Alert color="error" role="alert"><AlertContent>{state.error}</AlertContent></Alert>}
      <Field id="organizationName" label="Organization name" error={state.fieldErrors?.organizationName}><Input id="organizationName" name="organizationName" placeholder="BrightFit" required autoFocus value={org} onChange={(e) => setOrg(e.target.value)} /></Field>
      <label className="flex items-start gap-2 text-sm"><Checkbox name="isAgency" className="mt-0.5" checked={agency} onChange={(e) => setAgency(e.target.checked)} /><span>We run social for clients (an agency)<span className="block text-secondary">Each client gets its own workspace.</span></span></label>
      {agency && (
        <Field id="workspaceType" label="This first workspace is for">
          <NativeSelect id="workspaceType" name="workspaceType" value={kind} onChange={(e) => setKind(e.target.value as "client" | "brand")}><option value="client">A client</option><option value="brand">Our own agency</option></NativeSelect>
        </Field>
      )}
      <Field id="workspaceName" label={forClient ? "Your first client's name" : "Workspace name"} error={state.fieldErrors?.workspaceName}><Input id="workspaceName" name="workspaceName" placeholder={forClient ? "Harbor Street Dental" : "BrightFit"} required value={ws ?? (forClient ? "" : org)} onChange={(e) => setWs(e.target.value)} /></Field>
      <Field id="industry" label="Industry">
        <NativeSelect id="industry" name="industry" defaultValue=""><option value="">Choose an industry</option>{INDUSTRIES.map((i) => (<option key={i} value={i}>{i}</option>))}</NativeSelect>
      </Field>
      <Field id="timezone" label="Time zone">
        <NativeSelect id="timezone" name="timezone" value={tz} onChange={(e) => setTz(e.target.value)}>{zones.map((z) => (<option key={z} value={z}>{tzLabel(z)}</option>))}</NativeSelect>
      </Field>
      <Button type="submit" color="primary" size="lg" block loading={pending}>Continue</Button>
    </form>
  );
}
