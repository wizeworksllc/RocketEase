import { describe, expect, it, vi } from "vitest";
import { fitLength, readUgcScript } from "./script-prompt";

vi.mock("@/db", () => ({ db: {} }));

const line = (text: string, speaker: "presenter" | "cutaway" = "presenter") => ({ id: text, speaker, text });

describe("readUgcScript", () => {
  it("drops a line that describes a picture instead of saying something", () => {
    const r = readUgcScript(JSON.stringify({ lines: [
      { speaker: "presenter", text: "Stop guessing what's breaking." },
      { speaker: "cutaway", text: "WizeLens on screen, showing application insights and telemetry." },
      { speaker: "cutaway", text: "[Close-up of the dashboard]" },
      { speaker: "cutaway", text: "WizeLens shows the slow query.", show: "the trace view" },
    ] }));
    expect(r?.lines.map((l) => l.text)).toEqual(["Stop guessing what's breaking.", "WizeLens shows the slow query."]);
  });

  it("keeps the script to the length picked", () => {
    const long = Array.from({ length: 6 }, (_, i) => ({ text: `Line ${i} has quite a few words in it to say out loud.` }));
    const r = readUgcScript(JSON.stringify({ lines: long }), 15);
    const words = r!.lines.reduce((n, l) => n + l.text.split(" ").length, 0);
    expect(words).toBeLessThanOrEqual(Math.ceil(15 * 2.75 * 1.15));
  });
});

describe("fitLength", () => {
  it("keeps the hook and the call to action, and drops the longest middle line first", () => {
    const lines = [line("Hook."), line("A very long middle line with many many words in it here."), line("Short middle."), line("Try it.")];
    expect(fitLength(lines, 3).map((l) => l.text)).toEqual(["Hook.", "Short middle.", "Try it."]);
  });

  it("leaves a script that already fits alone", () => {
    const lines = [line("Hook."), line("Middle."), line("Try it.")];
    expect(fitLength(lines, 15)).toEqual(lines);
  });
});
