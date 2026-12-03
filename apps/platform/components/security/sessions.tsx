"use client";

import { Badge, Button } from "@wizeworks/silicaui-react";
import { authClient } from "@/lib/auth-client";
import { useActionFeedback } from "@/lib/use-action-feedback";

export type SessionRow = { token: string; createdAt: string; updatedAt: string; ipAddress?: string | null; userAgent?: string | null; current: boolean };

function describe(ua?: string | null) {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : /Firefox\//.test(ua) ? "Firefox" : "Browser";
  const os = /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Linux/.test(ua) ? "Linux" : "";
  return `${browser}${os ? ` on ${os}` : ""}`;
}

export function Sessions({ sessions }: { sessions: SessionRow[] }) {
  const { run, pending } = useActionFeedback();
  const revokeOthers = () => run(async () => { const r = await authClient.revokeOtherSessions(); return r.error ? { error: r.error.message ?? "Failed" } : { ok: "Other sessions signed out." }; });
  const revoke = (token: string) => run(async () => { const r = await authClient.revokeSession({ token }); return r.error ? { error: r.error.message ?? "Failed" } : { ok: "Session signed out." }; });
  return (
    <section aria-labelledby="sessions-heading" className="rounded-box border border-base-300 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 id="sessions-heading" className="text-base font-semibold">Sessions</h3><Button size="sm" variant="outline" color="neutral" disabled={pending || sessions.length < 2} onClick={revokeOthers}>Sign out other sessions</Button></div>
      {/* A list, not a table: four columns ran off a phone and hid the Sign out button. */}
      <ul className="mt-3 divide-y divide-base-300">
        {sessions.map((s) => (
          <li key={s.token} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-sm font-medium">{describe(s.userAgent)}{s.current && <Badge size="sm" variant="soft" color="neutral">This device</Badge>}</div>
              <div className="mt-0.5 text-xs break-all text-secondary">
                {/* Rendered in the viewer's own time zone, which the server cannot know. */}
                Last active <span suppressHydrationWarning>{new Date(s.updatedAt).toLocaleString()}</span>{s.ipAddress ? ` · ${s.ipAddress}` : ""}
              </div>
            </div>
            {!s.current && <Button size="sm" variant="outline" color="neutral" disabled={pending} onClick={() => revoke(s.token)}>Sign out</Button>}
          </li>
        ))}
      </ul>
    </section>
  );
}
