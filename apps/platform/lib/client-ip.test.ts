import { describe, expect, it } from "vitest";
import { clientIp } from "./client-ip";

const headers = (init: Record<string, string>) => new Headers(init);

describe("clientIp", () => {
  it("reads the one address Caddy writes", () => {
    expect(clientIp(headers({ "x-client-ip": "203.0.113.7" }), "x-client-ip")).toBe("203.0.113.7");
  });

  it("ignores X-Forwarded-For when the configured header is X-Client-IP", () => {
    const h = headers({ "x-client-ip": "203.0.113.7", "x-forwarded-for": "6.6.6.6, 203.0.113.7, 172.70.1.1" });
    expect(clientIp(h, "x-client-ip")).toBe("203.0.113.7");
  });

  it("takes the first X-Forwarded-For entry when that is the header", () => {
    expect(clientIp(headers({ "x-forwarded-for": " 198.51.100.4 , 10.0.0.1" }), "x-forwarded-for")).toBe("198.51.100.4");
  });

  it("answers null when the header is missing or empty", () => {
    expect(clientIp(headers({}), "x-client-ip")).toBeNull();
    expect(clientIp(headers({ "x-client-ip": " " }), "x-client-ip")).toBeNull();
  });
});
