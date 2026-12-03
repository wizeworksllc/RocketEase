/** A post format as people read it ("reel" → "Reel"). Unknown formats fall back to the raw word. */
export const FORMAT_WORD: Record<string, string> = { image: "Image", carousel: "Carousel", video: "Video", reel: "Reel", story: "Story", text: "Text", document: "Document" };
export const formatWord = (f: string) => FORMAT_WORD[f] ?? f;
