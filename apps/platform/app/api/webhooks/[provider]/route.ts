import { NextResponse } from "next/server";
import { db } from "@/db";
import { webhookReceipt } from "@/db/schema/connections";
import { unsendInstagramDm } from "@/lib/engagement/instagram-removal";
import { enqueue } from "@/lib/jobs/boss";
import { getAdapter, isProviderKey } from "@/lib/providers";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Subscription handshake. Only Meta sends one; every other network gets a 404, as if the route did not exist. */
export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const answer = isProviderKey(provider) ? getAdapter(provider).answerWebhookHandshake : undefined;
  if (!answer) return new NextResponse("not found", { status: 404 });
  const challenge = answer(Object.fromEntries(new URL(req.url).searchParams.entries()));
  if (challenge === null) return new NextResponse("forbidden", { status: 403 });
  return new NextResponse(challenge, { headers: { "content-type": "text/plain; charset=utf-8" } });
}

/** Fast-ack ingestion: verify, store one receipt per event (dedupe), enqueue processing. */
export async function POST(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  if (!isProviderKey(provider)) return new NextResponse("unknown provider", { status: 404 });
  const adapter = getAdapter(provider);
  const rawBody = await req.text();
  const headers = Object.fromEntries([...req.headers.entries()]);
  if (!adapter.verifyWebhook?.({ headers, rawBody })) return new NextResponse("bad signature", { status: 401 });
  let events;
  try {
    events = adapter.parseWebhook?.(rawBody) ?? [];
  } catch {
    return new NextResponse("bad payload", { status: 400 });
  }
  let queued = 0;
  for (const e of events) {
    if (provider === "meta" && e.kind === "instagram.unsend" && e.channelRemoteId) {
      const mid = (e.payload as { mid?: unknown })?.mid;
      if (typeof mid === "string" && mid) await unsendInstagramDm(e.channelRemoteId, mid);
      continue;
    }
    const [row] = await db.insert(webhookReceipt).values({ provider, eventId: e.eventId, channelRemoteId: e.channelRemoteId ?? null, payload: e }).onConflictDoNothing().returning({ id: webhookReceipt.id });
    if (!row) continue;
    await enqueue("webhook.process", { receiptId: row.id });
    queued++;
  }
  return NextResponse.json({ received: events.length, queued });
}
