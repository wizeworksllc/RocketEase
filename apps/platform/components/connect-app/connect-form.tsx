"use client";

import { useState, useTransition } from "react";
import { Alert, AlertContent, Button } from "@wizeworks/silicaui-react";
import { ShieldIcon } from "@rocketease/ui/icons";
import { allowApp, denyApp, type AnswerState } from "@/lib/actions/connect-app";
import { ALL_WORKSPACES, PermissionPicker, WorkspacePicker, type Choice, type OfferedScope } from "./pickers";

type Props = { query: string; app: { name: string; returnHost: string }; person: string; workspaces: Choice[]; offered: OfferedScope[] };

/** Says only what is true for the boxes ticked now. */
const limits = (name: string, scopes: string[]) =>
  scopes.includes("content.publish")
    ? `${name} can schedule a post only where no approval is needed. It can never send a reply or spend money. It can never do more than you can.`
    : `${name} can never publish on its own, send a reply, or spend money. It can never do more than you can.`;

/** The workspace opened last is ticked: one click connects the common case, and nothing more than that. */
export function ConnectForm({ query, app, person, workspaces, offered }: Props) {
  const [picked, setPicked] = useState<string[]>([workspaces[0].id]);
  const [scopes, setScopes] = useState(offered.filter((s) => s.onByDefault).map((s) => s.scope));
  const [error, setError] = useState<string | null>(null);
  const [answered, setAnswered] = useState<"allow" | "deny" | null>(null);
  const [pending, start] = useTransition();
  const all = picked.includes(ALL_WORKSPACES);

  const answer = (kind: "allow" | "deny", fn: () => Promise<AnswerState>) =>
    start(async () => {
      setError(null);
      const res = await fn().catch(() => ({ error: "That did not work. Try again." }) as AnswerState);
      if (!res.url) return setError(res.error ?? "That did not work. Try again.");
      setAnswered(kind);
      window.location.assign(res.url);
    });
  const allow = () => answer("allow", () => allowApp({ query, allWorkspaces: all, workspaceIds: all ? [] : picked, scopes }));

  // An app on this computer takes the answer without a new page, so this one must say it is done.
  if (answered) return <Done allowed={answered === "allow"} app={app.name} />;
  return (
    <form className="flex flex-col gap-6" onSubmit={(e) => { e.preventDefault(); allow(); }}>
      <Heading app={app} person={person} />
      <WorkspacePicker workspaces={workspaces} picked={picked} onChange={setPicked} />
      <PermissionPicker offered={offered} scopes={scopes} onChange={setScopes} />
      <p className="flex gap-2.5 rounded-field bg-base-200 px-3.5 py-3 text-sm leading-relaxed">
        <ShieldIcon size={18} className="mt-0.5 shrink-0" />
        <span>{limits(app.name, scopes)}</span>
      </p>
      {error && <Alert color="error" role="alert"><AlertContent>{error}</AlertContent></Alert>}
      <div className="flex justify-end gap-2.5">
        <Button type="button" variant="outline" color="neutral" disabled={pending} onClick={() => answer("deny", () => denyApp({ query }))}>Cancel</Button>
        <Button type="submit" color="primary" loading={pending} disabled={!picked.length || !scopes.length}>Allow</Button>
      </div>
    </form>
  );
}

function Heading({ app, person }: { app: Props["app"]; person: string }) {
  return (
    <div className="flex items-center gap-3.5">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-field border border-base-300 text-lg font-bold" aria-hidden>{app.name.charAt(0).toUpperCase()}</span>
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight break-words">Allow {app.name} to work in RocketEase?</h1>
        <p className="mt-1 text-sm break-words text-secondary">
          {app.returnHost && <>Goes back to <strong className="font-medium text-base-content">{app.returnHost}</strong> · </>}Signed in as {person}
        </p>
      </div>
    </div>
  );
}

function Done({ allowed, app }: { allowed: boolean; app: string }) {
  return (
    <div role="status">
      <h1 className="text-xl font-semibold tracking-tight">{allowed ? `${app} is connected` : "Not connected"}</h1>
      <p className="mt-2 text-sm leading-relaxed text-secondary">{allowed ? `Go back to ${app}. You can close this page.` : `${app} got no access. You can close this page.`}</p>
    </div>
  );
}
