import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "@rocketease/ui/security";

const directive = (csp: string, name: string) => csp.split("; ").find((d) => d.startsWith(`${name} `)) ?? "";

describe("content security policy", () => {
  it("allows Google's sign-in sources only when One Tap is on", () => {
    const off = contentSecurityPolicy({ nonce: "n", dev: false });
    expect(off).not.toContain("accounts.google.com");

    const on = contentSecurityPolicy({ nonce: "n", dev: false, googleSignIn: true });
    expect(directive(on, "script-src")).toContain("https://accounts.google.com/gsi/client");
    expect(directive(on, "style-src")).toContain("https://accounts.google.com/gsi/style");
    expect(directive(on, "connect-src")).toContain("https://accounts.google.com/gsi/");
    expect(directive(on, "frame-src")).toContain("https://accounts.google.com/gsi/");
  });

  it("keeps the nonce rule and adds storage where uploads and media go", () => {
    const csp = contentSecurityPolicy({ nonce: "abc", dev: false, storage: ["https://s.blob.core.windows.net"] });
    expect(directive(csp, "script-src")).toBe("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(directive(csp, "connect-src")).toBe("connect-src 'self' https://s.blob.core.windows.net");
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
  });
});
