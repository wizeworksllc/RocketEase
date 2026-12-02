import { describe, expect, it } from "vitest";
import { decideAccess, isInternalHost, tokensMatch, type AccessInput } from "./access";

const base: AccessInput = {
  selfHosted: false,
  configuredToken: "secret-token",
  host: "platform.rocketease.svc.cluster.local",
  token: "secret-token",
  operatorId: "op_1",
  operatorEmail: "ops@example.test",
};

describe("isInternalHost", () => {
  it.each(["localhost:5001", "127.0.0.1", "platform.rocketease.svc.cluster.local", "PLATFORM.ROCKETEASE.SVC.CLUSTER.LOCAL:80"])("accepts %s", (h) => expect(isInternalHost(h)).toBe(true));
  it.each([null, "app.rocketease.com", "svc.cluster.local.evil.test", "localhost.evil.test"])("refuses %s", (h) => expect(isInternalHost(h)).toBe(false));
});

describe("tokensMatch", () => {
  it("matches only the same token, whatever the length", () => {
    expect(tokensMatch("abc", "abc")).toBe(true);
    expect(tokensMatch("abc", "abcd")).toBe(false);
    expect(tokensMatch("", "abc")).toBe(false);
  });
});

describe("decideAccess", () => {
  it("lets the console in with its operator", () => {
    expect(decideAccess(base)).toEqual({ ok: true, operator: { id: "op_1", email: "ops@example.test" } });
  });
  it("does not exist on a self-hosted install, even with the token", () => {
    expect(decideAccess({ ...base, selfHosted: true })).toMatchObject({ ok: false, status: 404 });
  });
  it("does not exist when no token is configured", () => {
    expect(decideAccess({ ...base, configuredToken: undefined })).toMatchObject({ status: 404 });
    expect(decideAccess({ ...base, configuredToken: "  " })).toMatchObject({ status: 404 });
  });
  it("does not exist on the public hostname, even with the token", () => {
    expect(decideAccess({ ...base, host: "app.rocketease.com" })).toMatchObject({ status: 404 });
  });
  it("refuses a missing or wrong token", () => {
    expect(decideAccess({ ...base, token: null })).toMatchObject({ status: 401 });
    expect(decideAccess({ ...base, token: "secret-tokeN" })).toMatchObject({ status: 401 });
  });
  it("needs to know which operator is acting", () => {
    expect(decideAccess({ ...base, operatorEmail: " " })).toMatchObject({ status: 400 });
    expect(decideAccess({ ...base, operatorId: null })).toMatchObject({ status: 400 });
  });
});
