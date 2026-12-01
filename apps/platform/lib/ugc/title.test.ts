import { describe, expect, it } from "vitest";
import { titleSource, videoTitle } from "./title";

describe("videoTitle", () => {
  it("replaces the old default with the first line", () => {
    expect(videoTitle("Untitled UGC video", "", "Your app is slow.")).toBe("Your app is slow.");
  });

  it("keeps following the script while the title is ours", () => {
    expect(videoTitle("Your app is slow.", "Your app is slow.", "Logs say all is fine.")).toBe("Logs say all is fine.");
  });

  it("keeps a title a person typed", () => {
    expect(videoTitle("WizeLens launch", "Your app is slow.", "Something else.")).toBe("WizeLens launch");
  });

  it("is never Untitled: no script names it by kind and date", () => {
    expect(videoTitle("Untitled UGC video", "", "")).toMatch(/^Video · \d{1,2} [A-Z][a-z]{2}$/);
  });

  it("reads the first spoken line, else the brief", () => {
    expect(titleSource([{ text: " " }, { text: "Hi" }], { product: "P" })).toBe("Hi");
    expect(titleSource([], { product: "WizeLens" })).toBe("WizeLens");
  });
});
