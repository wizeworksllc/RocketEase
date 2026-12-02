import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const state = { configured: false, generate: vi.fn() };
vi.mock("@/lib/ai/client", () => ({
  AI_UNCONFIGURED: "AI drafting isn't configured for this workspace.",
  aiConfigured: () => state.configured,
  aiGenerator: () => state.generate,
}));
vi.mock("@/lib/ai/context", () => ({
  loadBrandContext: async () => ({ voice: { tone: "", audience: "", doList: [], dontList: [], examples: [] }, brand: "" }),
  loadDraftChannels: async () => [],
  loadReplyContext: async () => null,
  loadTitleSubject: async (_ws: string, itemId: string) => (itemId === "missing" ? null : { createdAt: new Date("2026-12-03T12:00:00Z"), assetKinds: ["video"] }),
}));
vi.mock("@/lib/session", () => ({
  requireCapability: async () => ({ session: { user: { id: "u1" } }, workspace: { organizationId: "org1", timezone: "UTC" } }),
}));
vi.mock("@/lib/telemetry", () => ({ track: async () => undefined }));

const { suggestTitle } = await import("./ai");

beforeEach(() => {
  state.configured = false;
  state.generate.mockReset();
});

describe("suggestTitle", () => {
  it("falls back to the first line, and says why, when AI is not configured", async () => {
    const r = await suggestTitle({ workspaceId: "ws1", itemId: "i1", text: "Launch day is here.\nMore below." });
    expect(r).toEqual({ title: "Launch day is here.", source: "derived", note: "AI drafting isn't configured for this workspace." });
    expect(state.generate).not.toHaveBeenCalled();
  });

  it("names an empty post by its media and day", async () => {
    expect(await suggestTitle({ workspaceId: "ws1", itemId: "i1", text: "" })).toEqual({ title: "Video · 3 Dec", source: "derived" });
  });

  it("falls back when the model fails", async () => {
    state.configured = true;
    state.generate.mockResolvedValue({ error: "AI drafting is unavailable right now. Try again in a moment." });
    const r = await suggestTitle({ workspaceId: "ws1", itemId: "i1", text: "Launch day is here." });
    expect(r).toMatchObject({ title: "Launch day is here.", source: "derived" });
  });

  it("returns the model's title when it answers", async () => {
    state.configured = true;
    state.generate.mockResolvedValue({ text: "Launch day, in full" });
    expect(await suggestTitle({ workspaceId: "ws1", itemId: "i1", text: "Launch day is here." })).toEqual({ title: "Launch day, in full", source: "ai" });
  });

  it("titles a post not saved yet from its text alone, reading nothing outside the workspace", async () => {
    expect(await suggestTitle({ workspaceId: "ws1", itemId: "missing", text: "Fresh bread daily" })).toEqual({ title: "Fresh bread daily", source: "derived", note: "AI drafting isn't configured for this workspace." });
  });
});
