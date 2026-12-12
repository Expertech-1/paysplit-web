import { describe, expect, it } from "vitest";

import { dayParam, endOfLagosDay, lagosDayRange, oneOf, textParam } from "./filters";

describe("admin list filters", () => {
  it("keeps trimmed text and drops empty, repeated or long values", () => {
    expect(textParam("  ada ")).toBe("ada");
    expect(textParam("   ")).toBeUndefined();
    expect(textParam(["a", "b"])).toBeUndefined();
    expect(textParam("x".repeat(101))).toBeUndefined();
  });

  it("only accepts known options", () => {
    expect(oneOf("admin_test", ["admin_test", "collection_account"])).toBe("admin_test");
    expect(oneOf("other", ["admin_test"])).toBeUndefined();
  });

  it("only accepts real calendar days", () => {
    expect(dayParam("2026-12-01")).toBe("2026-12-01");
    expect(dayParam("2026-02-30")).toBeUndefined();
    expect(dayParam("2026-12-1")).toBeUndefined();
  });

  it("turns Lagos days into an inclusive range", () => {
    expect(lagosDayRange("2026-12-01", "2026-12-31")).toEqual({
      from: "2026-12-01T00:00:00+01:00",
      to: "2027-01-01T00:00:00+01:00",
    });
    expect(lagosDayRange(undefined, undefined)).toEqual({ from: undefined, to: undefined });
    expect(endOfLagosDay("2028-02-28")).toBe("2028-02-29T00:00:00+01:00");
  });
});
