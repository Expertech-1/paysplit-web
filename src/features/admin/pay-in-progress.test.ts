import { describe, expect, it } from "vitest";

import { payInProgress } from "./pay-in-progress";

const NOW = Date.parse("2026-12-12T10:00:00Z");
const confirmed = (minutesAgo: number) => new Date(NOW - minutesAgo * 60_000).toISOString();

describe("payInProgress", () => {
  it("waits for the provider while queued or pending", () => {
    expect(payInProgress({ status: "pending", confirmedAt: null, split: null }, NOW)).toBe("awaiting_provider");
  });

  it("waits briefly for the split after confirmation, then reports that none ran", () => {
    expect(payInProgress({ status: "confirmed", confirmedAt: confirmed(1), split: null }, NOW)).toBe("awaiting_split");
    expect(payInProgress({ status: "confirmed", confirmedAt: confirmed(3), split: null }, NOW)).toBe("no_split");
  });

  it("is done once a failed pay-in or a finished split is known", () => {
    expect(payInProgress({ status: "failed", confirmedAt: null, split: null }, NOW)).toBe("done");
  });
});
