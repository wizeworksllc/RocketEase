import { describe, expect, it, vi } from "vitest";
import { TITLE_REQUIRED } from "@/lib/content-title";

vi.mock("server-only", () => ({}));
const requireCapability = vi.fn();
vi.mock("@/lib/session", () => ({ requireCapability }));
vi.mock("@/db", () => ({ db: {} }));
vi.mock("@/lib/audit", () => ({ audit: async () => undefined }));
vi.mock("@/lib/telemetry", () => ({ track: async () => undefined }));
vi.mock("@/lib/content", () => ({ inferFormat: () => "text", summarizeItem: async () => undefined, validateVariant: async () => ({ issues: [] }) }));
vi.mock("@/lib/authoring", () => ({ createContentItem: async () => ({}), ownedAssetIds: async () => [] }));

const { saveDraft } = await import("./drafts");

describe("saveDraft", () => {
  it("refuses an empty title before touching anything", async () => {
    expect(await saveDraft({ workspaceId: "ws1", itemId: "i1", title: "   ", sharedText: "Hello" })).toEqual({ error: TITLE_REQUIRED });
    expect(requireCapability).not.toHaveBeenCalled();
  });
});
