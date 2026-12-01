/*
 * The face-and-voice release a business asks a real person to sign. Pure: the
 * PDF, the email and the tests all read the same words from here. Wording
 * approved 2026-12-01; videos already posted stay up when it ends.
 */
import { z } from "zod";

export const RELEASE_VERSION = "Form v1";

export const releaseSchema = z.object({
  business: z.string().trim().min(1, "Add your business name.").max(120),
  person: z.string().trim().min(1, "Add their full name.").max(120),
  contact: z.string().trim().email("Add an email they can write to."),
  scope: z.enum(["both", "organic"]),
  endsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the day the release ends."),
});

export type ReleaseInput = z.infer<typeof releaseSchema>;

export type ReleaseSection = { title: string; body: string };

/** "2027-11-30" as "30 November 2027", the same on every machine. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export const releaseTitle = "Permission to use my face and voice in AI-made videos";

export function releaseSections(r: ReleaseInput): ReleaseSection[] {
  const ads = r.scope === "both";
  return [
    { title: "1. What I allow", body: `The business may use the photos of me and the recordings of my voice that I give it to make videos with AI. In these videos, a computer-made version of me says words that the business writes. I did not say those words myself.` },
    { title: "2. Where the videos may appear", body: ads ? "In posts on the business's own social media accounts, and in paid ads." : "In posts on the business's own social media accounts only. Not in paid ads." },
    { title: "3. How long", body: `From the day I sign until ${longDate(r.endsOn)}. After that day, the business makes no new videos of me and posts none. Videos posted before that day may stay up.` },
    { title: "4. What the business promises", body: "It labels every video as made with AI. It does not show me as a customer, or say that I use or recommend a product. It uses my photos and voice only for these videos. It shares them only with the service that makes the videos, and with no one else." },
    { title: "5. Stopping", body: `I can take back this permission at any time. I write to ${r.contact}. The business then makes no new videos of me and posts none. Videos already posted may stay up.` },
    { title: "6. Payment", body: "Tick one below. If paid, write the amount." },
    { title: "7. Age", body: "I am 18 or older. If not, my parent or guardian also signs below." },
  ];
}

export const releaseFootnote = "Made with RocketEase. A starting point, not legal advice. Ask a lawyer if it fits your case and your country.";

export const releaseFileName = (r: Pick<ReleaseInput, "person">) => `Release - ${r.person.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim()}.pdf`;
