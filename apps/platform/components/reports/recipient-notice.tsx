import { headers } from "next/headers";
import { buttonClasses } from "@wizeworks/silicaui-react/server";
import { clientIp } from "@/lib/client-ip";
import { rateLimit } from "@/lib/reports/rate-limit";

/** The one layout for the public confirm and stop pages: a title, one paragraph, at most one button. */
export function RecipientNotice({ title, body, action, label }: { title: string; body: string; action?: () => Promise<void>; label?: string }) {
  return (
    <main className="mx-auto w-full max-w-140 px-6 py-16">
      <h1 className="app-title">{title}</h1>
      <p className="mt-2 text-base text-secondary">{body}</p>
      {action && (
        <form action={action} className="mt-6">
          <button type="submit" className={buttonClasses({ color: "primary" })}>{label}</button>
        </form>
      )}
    </main>
  );
}

/** Who pressed the button, for the audit trail, and whether this address is asking too often. */
export async function recipientVisitor(scope: string) {
  const h = await headers();
  const ip = clientIp(h);
  return { ip, userAgent: h.get("user-agent"), allowed: rateLimit(`${scope}:${ip ?? "unknown"}`, 20, 60_000).ok };
}
