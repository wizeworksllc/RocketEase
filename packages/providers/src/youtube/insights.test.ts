import { beforeEach, describe, expect, it, vi } from "vitest";

const yt = vi.hoisted(() => vi.fn());
vi.mock("./client", async (orig) => ({ ...(await orig<typeof import("./client")>()), yt }));

const { fetchInsights } = await import("./insights");

const cred = { accessToken: "tok" } as never;
const ch = { id: "c1", remoteId: "UC1", kind: "youtube_channel", capabilities: { insights: { organic: true } } } as never;
const startDateOf = (path: string) => new URLSearchParams(path.split("?")[1]).get("startDate");
const videoCall = () => yt.mock.calls.map((c) => String(c[0])).find((p) => p.includes("dimensions=video"))!;

beforeEach(() => {
  yt.mockReset();
  yt.mockResolvedValue({ body: {} });
});

describe("YouTube per-video totals", () => {
  it("start the day before the oldest video was published, so each total covers the video's whole life", async () => {
    await fetchInsights(cred, ch, { since: "2026-12-05", until: "2026-12-08", postRemoteIds: ["v1"], postsPublishedFrom: "2026-10-20" });
    expect(startDateOf(videoCall())).toBe("2026-10-19");
  });

  it("fall back to the window when no publish day is known", async () => {
    await fetchInsights(cred, ch, { since: "2026-12-05", until: "2026-12-08", postRemoteIds: ["v1"] });
    expect(startDateOf(videoCall())).toBe("2026-12-04");
  });

  it("keep the channel's daily series on the pull window", async () => {
    await fetchInsights(cred, ch, { since: "2026-12-05", until: "2026-12-08", postRemoteIds: ["v1"], postsPublishedFrom: "2026-10-20" });
    const series = yt.mock.calls.map((c) => String(c[0])).find((p) => p.includes("dimensions=day"))!;
    expect(startDateOf(series)).toBe("2026-12-05");
  });
});
