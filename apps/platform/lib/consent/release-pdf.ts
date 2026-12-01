/*
 * The release as a real one-page A4 PDF with fields a person can type in.
 * Drawn in code with pdf-lib: production has no Chromium (lib/reports/pdf.ts).
 * Uses the standard Helvetica, so a name it cannot write is refused, never misprinted.
 */
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import { RELEASE_VERSION, releaseFootnote, releaseSections, releaseTitle, type ReleaseInput } from "./release";

const A4 = { w: 595.28, h: 841.89 };
const M = 54;
const INK = rgb(0.04, 0.04, 0.04);
const GREY = rgb(0.4, 0.4, 0.4);
const FIELD = rgb(0.93, 0.95, 1);

type Pen = { page: PDFPage; font: PDFFont; bold: PDFFont; y: number };

/** Words that fit `width`, line by line. */
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) { lines.push(line); line = word; } else line = next;
  }
  return line ? [...lines, line] : lines;
}

function write(pen: Pen, text: string, o: { size?: number; bold?: boolean; color?: ReturnType<typeof rgb>; gap?: number } = {}) {
  const size = o.size ?? 10.5;
  const font = o.bold ? pen.bold : pen.font;
  for (const l of wrap(text, font, size, A4.w - 2 * M)) {
    pen.page.drawText(l, { x: M, y: pen.y, size, font, color: o.color ?? INK });
    pen.y -= size * 1.38;
  }
  pen.y -= o.gap ?? 0;
}

function field(doc: PDFDocument, pen: Pen, name: string, x: number, y: number, width: number) {
  const f = doc.getForm().createTextField(name);
  f.addToPage(pen.page, { x, y, width, height: 16, borderWidth: 0, backgroundColor: FIELD, font: pen.font });
  f.setFontSize(10);
}

function checkbox(doc: PDFDocument, pen: Pen, name: string, label: string, x: number) {
  doc.getForm().createCheckBox(name).addToPage(pen.page, { x, y: pen.y - 2, width: 10, height: 10, borderWidth: 1, borderColor: INK });
  pen.page.drawText(label, { x: x + 15, y: pen.y, size: 10.5, font: pen.font, color: INK });
}

function payment(doc: PDFDocument, pen: Pen) {
  checkbox(doc, pen, "payment_none", "No payment", M);
  checkbox(doc, pen, "payment_paid", "Paid:", M + 120);
  field(doc, pen, "payment_amount", M + 170, pen.y - 4, 160);
  pen.y -= 26;
}

/** Two signature columns pinned above the footer. */
function signatures(doc: PDFDocument, pen: Pen, person: string) {
  const col = (A4.w - 2 * M - 24) / 2;
  const rows: [string, string, string][] = [
    ["person_signature", "My signature", "business_name"],
    ["person_date", "Date", "business_title"],
    ["guardian_signature", "Parent or guardian, if I am under 18", "business_signature"],
  ];
  const right = ["For the business: name", "Title", "Signature and date"];
  let y = M + 120;
  rows.forEach(([left, label, r], i) => {
    field(doc, pen, left, M, y, col);
    field(doc, pen, r, M + col + 24, y, col);
    pen.page.drawText(label, { x: M, y: y - 11, size: 8.5, font: pen.font, color: GREY });
    pen.page.drawText(right[i], { x: M + col + 24, y: y - 11, size: 8.5, font: pen.font, color: GREY });
    y -= 36;
  });
  pen.page.drawText(`Printed name: ${person}`, { x: M, y: M + 144, size: 10, font: pen.bold, color: INK });
}

function footer(pen: Pen) {
  pen.page.drawLine({ start: { x: M, y: M + 4 }, end: { x: A4.w - M, y: M + 4 }, thickness: 0.5, color: rgb(0.85, 0.85, 0.85) });
  pen.page.drawText(releaseFootnote, { x: M, y: M - 8, size: 8, font: pen.font, color: GREY });
  pen.page.drawText(RELEASE_VERSION, { x: A4.w - M - pen.font.widthOfTextAtSize(RELEASE_VERSION, 8), y: M - 8, size: 8, font: pen.font, color: GREY });
}

/** The first value Helvetica cannot write, so the form can say which one. */
export function unwritable(r: ReleaseInput, font: PDFFont): keyof ReleaseInput | null {
  for (const k of ["business", "person", "contact"] as const) {
    try { font.encodeText(r[k]); } catch { return k; }
  }
  return null;
}

export type ReleasePdf = { ok: true; bytes: Uint8Array } | { ok: false; field: keyof ReleaseInput };

export async function buildReleasePdf(r: ReleaseInput): Promise<ReleasePdf> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Release - ${r.person}`);
  doc.setCreator("RocketEase");
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const bad = unwritable(r, font);
  if (bad) return { ok: false, field: bad };
  const pen: Pen = { page: doc.addPage([A4.w, A4.h]), font, bold, y: A4.h - M - 6 };
  write(pen, releaseTitle, { size: 16, bold: true, gap: 2 });
  write(pen, `Between ${r.person} ("I") and ${r.business} ("the business").`, { color: GREY, gap: 8 });
  for (const s of releaseSections(r)) {
    write(pen, s.title, { bold: true });
    write(pen, s.body, { gap: 6 });
    if (s.title.startsWith("6.")) payment(doc, pen);
  }
  signatures(doc, pen, r.person);
  footer(pen);
  return { ok: true, bytes: await doc.save() };
}
