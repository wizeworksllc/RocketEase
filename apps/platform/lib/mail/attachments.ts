/*
 * Files made at delivery from a template's data, so the outbox row stays small
 * and the emailed PDF is the same one the Download button gives.
 */
import { buildReleasePdf } from "@/lib/consent/release-pdf";
import { releaseFileName, releaseSchema } from "@/lib/consent/release";

export type Attachment = { filename: string; content: Buffer; contentType: string };

export async function attachmentsFor(template: string, data: Record<string, unknown>): Promise<Attachment[]> {
  if (template !== "face.release_request") return [];
  const release = releaseSchema.parse(data.release);
  const pdf = await buildReleasePdf(release);
  if (!pdf.ok) throw new Error(`Release form cannot write the ${pdf.field}`);
  return [{ filename: releaseFileName(release), content: Buffer.from(pdf.bytes), contentType: "application/pdf" }];
}
