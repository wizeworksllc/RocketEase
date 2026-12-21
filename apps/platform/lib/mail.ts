/*
 * Transactional email only (onboarding.md "Lifecycle communication"): transport, never marketing.
 * Templates live in lib/mail/templates/*. The worker calls `deliverMail`, which does the SMTP call.
 */
import nodemailer, { type Mail } from "nodemailer";
import { log } from "./log";
import { attachmentsFor } from "./mail/attachments";
import { TEMPLATES, type MailTemplate, type Rendered } from "./mail/templates";

export type { MailTemplate };

const FROM = process.env.MAIL_FROM ?? "RocketEase <no-reply@rocketease.local>";

export function renderMail<T extends MailTemplate>(template: T, data: Parameters<(typeof TEMPLATES)[T]>[0]): Rendered {
  return (TEMPLATES[template] as (d: unknown) => Rendered)(data);
}

/** The name we greet the mail server with. In a pod nodemailer says [127.0.0.1], and Google's relay closes on that. */
export const helloName = (from: string = FROM) => /@([^\s>@]+)>?\s*$/.exec(from)?.[1];

let transport: Mail | null | undefined;

/** Test seam: swap the SMTP transport (null = log only). */
export function setMailTransport(t: Mail | null | undefined) {
  transport = t;
}
function getTransport() {
  if (transport !== undefined) return transport;
  const url = process.env.SMTP_URL;
  if (!url) {
    transport = null;
    log.warn("SMTP_URL not set — emails are logged, not sent");
    return transport;
  }
  transport = nodemailer.createTransport({ url, name: helloName() });
  return transport;
}

/** Actual SMTP delivery. Called by the worker; safe to call inline in dev. */
export async function deliverMail(input: { to: string; template: string; data: Record<string, unknown>; replyTo?: string }) {
  if (!(input.template in TEMPLATES)) throw new Error(`Unknown mail template: ${input.template}`);
  const msg = renderMail(input.template as MailTemplate, input.data as never);
  const attachments = await attachmentsFor(input.template, input.data);
  const t = getTransport();
  if (!t) {
    log.info("mail (not sent)", { to: input.to, template: input.template, subject: msg.subject, attachments: attachments.length });
    return;
  }
  await t.sendMail({ from: FROM, to: input.to, replyTo: input.replyTo || undefined, subject: msg.subject, html: msg.html, text: msg.text, attachments });
}
