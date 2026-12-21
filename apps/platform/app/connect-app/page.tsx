import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { Mark } from "@rocketease/ui/icons";
import { Wordmark } from "@rocketease/ui/brand";
import { ConnectForm } from "@/components/connect-app/connect-form";
import { capabilitiesOf } from "@/lib/authz";
import { API_SCOPES } from "@/lib/api/scopes";
import { appRequest } from "@/lib/oauth/consent";
import { toQuery } from "@/lib/oauth/query";
import { getSession, listUserWorkspaces } from "@/lib/session";

export const metadata: Metadata = { title: "Connect an app", robots: { index: false }, referrer: "no-referrer" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Where a person decides what an AI app may do (images/connect-app.png). Better Auth opens it with a signed query. */
export default async function ConnectAppPage({ searchParams }: Props) {
  const query = toQuery(await searchParams);
  const session = await getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/connect-app?${query}`)}`);
  const app = await appRequest(query);
  if (!app) return <Frame><Note title="This request is too old" text="Go back to the app and connect again. A request works for 10 minutes." /></Frame>;

  const workspaces = await listUserWorkspaces(session.user.id);
  if (!workspaces.length) return <Frame><Note title="Create a workspace first" text={`${app.appName} works inside a workspace, and you have none yet. Create one, then connect the app again.`} href="/onboarding" action="Create a workspace" /></Frame>;

  const held = new Set<string>(workspaces.flatMap((w) => capabilitiesOf({ role: w.role, grants: w.grants })));
  const manyOrgs = new Set(workspaces.map((w) => w.organizationId)).size > 1;
  return (
    <Frame foot="You can end this at any time in Settings › AI apps.">
      <ConnectForm
        query={query}
        app={{ name: app.appName, returnHost: app.returnHost }}
        person={`${session.user.name} (${session.user.email})`}
        workspaces={workspaces.map((w) => ({ id: w.id, name: w.name, detail: manyOrgs ? w.organizationName : null }))}
        offered={API_SCOPES.filter((s) => held.has(s.scope)).map(({ scope, label, plain, onByDefault }) => ({ scope, label, plain, onByDefault }))}
      />
    </Frame>
  );
}

function Frame({ foot, children }: { foot?: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center bg-base-200 px-4 py-10">
      <div className="mb-6 flex items-center gap-2.5 font-bold">
        <Mark size={28} />
        <Wordmark />
      </div>
      <main className="w-full max-w-140 rounded-box border border-base-300 bg-base-100 p-6 sm:p-8">{children}</main>
      {foot && <p className="mt-4 text-center text-sm text-secondary">{foot}</p>}
    </div>
  );
}

function Note({ title, text, href, action }: { title: string; text: string; href?: string; action?: string }) {
  return (
    <>
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-secondary">{text}</p>
      {href && <Link href={href} className={buttonClasses({ color: "primary", className: "mt-5" })}>{action}</Link>}
    </>
  );
}
