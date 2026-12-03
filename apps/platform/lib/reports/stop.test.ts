import { beforeAll, describe, expect, it } from "vitest";
import { isWellFormedToken, readStopToken, stopToken } from "./share";
import { CLIENT_REPORT_TEMPLATES } from "@/lib/mail/templates/client-report";

const ID = "6f1c2b9e-4a7d-4e1f-9c3b-2d8e5a7f1b04";

beforeAll(() => {
  process.env.BETTER_AUTH_SECRET = "test-secret-for-report-shares";
});

describe("stop tokens", () => {
  it("names the recipient it was signed for", () => {
    expect(readStopToken(stopToken(ID))).toBe(ID);
  });

  it("refuses a changed id, a cut-off token and a share token", () => {
    const [, sig] = stopToken(ID).split(".");
    expect(readStopToken(`${ID.replace("6f", "7f")}.${sig}`)).toBeNull();
    expect(readStopToken(stopToken(ID).slice(0, -3))).toBeNull();
    expect(readStopToken("")).toBeNull();
    expect(isWellFormedToken(stopToken(ID))).toBe(false);
  });
});

describe("client report email", () => {
  const base = { brand: { name: "Lumen Yoga Studio" }, reportName: "Monthly studio report", period: "Nov 2026", url: "https://app.example/r/x.y", expiresLabel: "Dec 31, 2026" };

  it("carries the stop link when the reader is outside the workspace", () => {
    const mail = CLIENT_REPORT_TEMPLATES.client_report({ ...base, stopUrl: "https://app.example/r/stop/a.b" });
    expect(mail.html).toContain('href="https://app.example/r/stop/a.b"');
    expect(mail.text).toContain("Stop these emails: https://app.example/r/stop/a.b");
  });

  it("leaves it out for workspace members", () => {
    expect(CLIENT_REPORT_TEMPLATES.client_report(base).html).not.toContain("Stop these emails");
  });
});
