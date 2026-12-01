/*
 * A face release sent to the person it names. Branded as the business, like
 * client reports, because it reaches someone outside the workspace. The PDF is
 * attached at delivery (lib/mail/attachments.ts); replies go to the owner.
 */
import type { ReleaseInput } from "@/lib/consent/release";
import { brandedLayout, esc } from "./layout";

const firstName = (person: string) => person.trim().split(/\s+/)[0];

export const RELEASE_TEMPLATES = {
  "face.release_request": (d: { release: ReleaseInput }) => {
    const { business, person } = d.release;
    const lines = [
      `${business} wants to make short videos with AI that show your face and use your voice. They need your written permission first.`,
      "The form is attached. It says where the videos may appear, how long the permission lasts, and how to stop it at any time.",
      "If you agree, sign it on screen or print it, and reply to this email with the signed copy. If you do not agree, do nothing.",
    ];
    return {
      subject: `${business} asks to use your face and voice in videos`,
      html: brandedLayout(
        { name: business, footerText: `Sent by ${business} through RocketEase. Your reply goes to ${business}.` },
        "Your permission, please",
        `<p>Hi ${esc(firstName(person))},</p>${lines.map((l) => `<p>${esc(l)}</p>`).join("")}<p style="font-size:13px;color:#737373">Attached: the release form (PDF).</p>`,
      ),
      text: `Hi ${firstName(person)},\n\n${lines.join("\n\n")}\n\nAttached: the release form (PDF).`,
    };
  },
} as const;
