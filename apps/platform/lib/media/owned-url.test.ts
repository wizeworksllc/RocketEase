import { beforeAll, describe, expect, it } from "vitest";
import { mintMediaToken, readMediaToken } from "./owned-url";

beforeAll(() => {
  process.env.BETTER_AUTH_SECRET = "test-secret";
});

describe("owned media tokens", () => {
  it("round-trips the storage key", () => {
    expect(readMediaToken(mintMediaToken("org/ws/original/a.jpg"))).toBe("org/ws/original/a.jpg");
  });

  it("refuses an expired token", () => {
    const t = mintMediaToken("k", 60, Date.now() - 120_000);
    expect(readMediaToken(t)).toBeNull();
  });

  it("refuses a forged key", () => {
    const [, sig] = mintMediaToken("mine").split(".");
    const forged = `${Buffer.from(JSON.stringify({ k: "theirs", e: 9_999_999_999 })).toString("base64url")}.${sig}`;
    expect(readMediaToken(forged)).toBeNull();
    expect(readMediaToken("not-a-token")).toBeNull();
  });
});
