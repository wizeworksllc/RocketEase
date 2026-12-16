import { describe, expect, it } from "vitest";
import { inboxPollDue, POLL_ONLY_EVERY_MS } from "./cadence";

const now = Date.parse("2026-10-24T12:00:00Z");
const ago = (min: number) => new Date(now - min * 60_000);

describe("inboxPollDue", () => {
  it("polls a channel that has never synced", () => expect(inboxPollDue(undefined, now)).toBe(true));
  it("polls every tick while there is recent activity", () => expect(inboxPollDue({ freshAt: ago(5), lastSuccessAt: ago(2) }, now)).toBe(true));
  it("backs off when the channel is quiet", () => expect(inboxPollDue({ freshAt: ago(90), lastSuccessAt: ago(2) }, now)).toBe(false));
  it("polls a quiet channel again after about 15 minutes", () => expect(inboxPollDue({ freshAt: ago(90), lastSuccessAt: ago(14) }, now)).toBe(true));
  it("polls every tick for an hour after a post goes out", () => expect(inboxPollDue({ freshAt: ago(90), lastSuccessAt: ago(2) }, now, ago(10))).toBe(true));
  it("backs off again once the post is an hour old", () => expect(inboxPollDue({ freshAt: ago(90), lastSuccessAt: ago(2) }, now, ago(61))).toBe(false));
});

describe("inboxPollDue for a polling-only DM channel", () => {
  const quiet = { freshAt: ago(90), lastSuccessAt: ago(2) };
  it("waits between polls", () => expect(inboxPollDue(quiet, now, null, POLL_ONLY_EVERY_MS)).toBe(false));
  it("polls again after about 4 minutes, not 14", () => expect(inboxPollDue({ ...quiet, lastSuccessAt: ago(4) }, now, null, POLL_ONLY_EVERY_MS)).toBe(true));
});
