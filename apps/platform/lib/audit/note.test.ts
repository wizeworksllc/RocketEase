import { describe, expect, it } from "vitest";
import { actionLabel, deviceOf, noteOf } from "./note";

describe("audit note", () => {
  it("hides ids, names the device and formats dates", () => {
    const n = noteOf({ after: { ip: "203.0.113.4", shareId: "25f5bbf5", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X)", expiresAt: "2027-01-02T02:33:26.921Z" } });
    expect(n).toBe("ip: 203.0.113.4, on iPhone or iPad, expires at: Jan 2, 2027, 2:33 AM UTC");
  });
  it("prefers the written note, then after, then before", () => {
    expect(noteOf({ note: "Jordan Lee (Creator)", after: { a: 1 } })).toBe("Jordan Lee (Creator)");
    expect(noteOf({ before: { role: "client_approver", userId: "u1" } })).toBe("role: client approver");
    expect(noteOf({ after: { passcode: false } })).toBe("passcode: no");
  });
  it("reads action codes as words", () => {
    expect(actionLabel("approval_policy.create")).toEqual({ group: "Approval policy", verb: "create" });
    expect(deviceOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("Windows");
  });
});
