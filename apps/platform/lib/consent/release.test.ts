import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { attachmentsFor } from "@/lib/mail/attachments";
import { renderMail } from "@/lib/mail";
import { buildReleasePdf } from "./release-pdf";
import { longDate, releaseFileName, releaseSections, type ReleaseInput } from "./release";

const R: ReleaseInput = { business: "WizeWorks LLC", person: "Dana Ortiz-Peña", contact: "owner@example.com", scope: "both", endsOn: "2027-11-30" };

describe("release wording", () => {
  it("names the end day, the contact and what happens to posted videos", () => {
    const text = releaseSections(R).map((s) => s.body).join(" ");
    expect(longDate("2027-11-30")).toBe("30 November 2027");
    expect(text).toContain("until 30 November 2027");
    expect(text).toContain("I write to owner@example.com");
    expect(text).toContain("Videos posted before that day may stay up");
  });

  it("says posts only, not ads, for a posts-only release", () => {
    expect(releaseSections({ ...R, scope: "organic" })[1].body).toContain("Not in paid ads");
    expect(releaseSections(R)[1].body).toContain("and in paid ads");
  });

  it("makes a file name a disk accepts", () => {
    expect(releaseFileName({ person: 'A/B: "C"' })).toBe("Release - A B C.pdf");
  });
});

describe("release PDF", () => {
  it("is one A4 page with fields to type in", async () => {
    const pdf = await buildReleasePdf(R);
    if (!pdf.ok) throw new Error(pdf.field);
    const doc = await PDFDocument.load(pdf.bytes);
    expect(doc.getPageCount()).toBe(1);
    const names = doc.getForm().getFields().map((f) => f.getName());
    expect(names).toEqual(expect.arrayContaining(["person_signature", "person_date", "guardian_signature", "business_signature", "payment_none", "payment_paid"]));
  });

  it("refuses a name Helvetica cannot write instead of misprinting it", async () => {
    expect(await buildReleasePdf({ ...R, person: "李小龙" })).toEqual({ ok: false, field: "person" });
  });
});

describe("release email", () => {
  it("is branded as the business and escapes what it is given", () => {
    const m = renderMail("face.release_request", { release: { ...R, business: "Bob <b>&</b> Co" } });
    expect(m.subject).toBe("Bob <b>&</b> Co asks to use your face and voice in videos");
    expect(m.html).toContain("Bob &lt;b&gt;&amp;&lt;/b&gt; Co");
    expect(m.html).toContain("Hi Dana,");
    expect(m.text).toContain("reply to this email with the signed copy");
  });

  it("attaches the same PDF at delivery, and nothing to other mail", async () => {
    const [file] = await attachmentsFor("face.release_request", { release: R });
    expect(file).toMatchObject({ filename: "Release - Dana Ortiz-Peña.pdf", contentType: "application/pdf" });
    expect(file.content.subarray(0, 5).toString()).toBe("%PDF-");
    expect(await attachmentsFor("notification", {})).toEqual([]);
  });
});
