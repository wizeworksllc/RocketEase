/*
 * Logos are embedded in reports and creative, so each stays under one size.
 * A big picture is shrunk in the browser first; an SVG is never touched.
 */
export const MAX_LOGO_BYTES = 512 * 1024;

const EDGES = [2048, 1600, 1200, 1000, 800, 600];
const TYPES = ["image/png", "image/webp"] as const;
const EXT: Record<(typeof TYPES)[number], string> = { "image/png": "png", "image/webp": "webp" };

const blobOf = (canvas: HTMLCanvasElement, type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.92));

function drawn(bitmap: ImageBitmap, edge: number) {
  const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/** The file to upload, and whether it had to be made smaller to fit. Transparency is kept. */
export async function fitLogo(file: File): Promise<{ file: File; shrunk: boolean }> {
  if (file.size <= MAX_LOGO_BYTES || file.type === "image/svg+xml") return { file, shrunk: false };
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return { file, shrunk: false };
  try {
    for (const edge of EDGES) {
      const canvas = drawn(bitmap, edge);
      for (const type of TYPES) {
        const blob = await blobOf(canvas, type);
        if (blob && blob.type === type && blob.size <= MAX_LOGO_BYTES) {
          return { file: new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.${EXT[type]}`, { type }), shrunk: true };
        }
      }
    }
  } finally {
    bitmap.close();
  }
  return { file, shrunk: false };
}

export const SHRUNK_NOTE = "It was over 512 KB, so it was resized to fit.";
