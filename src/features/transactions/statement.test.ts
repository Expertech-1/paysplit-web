import { describe, expect, it } from "vitest";

import { defaultStatementPeriod, statementSchema } from "./statement";

describe("statement period", () => {
  it("defaults to this month so far, in Lagos days", () => {
    // 23:30 UTC on 31 Dec is already 1 Jan in Lagos.
    expect(defaultStatementPeriod(new Date("2026-12-31T23:30:00Z"))).toEqual({ from: "2027-01-01", to: "2027-01-01" });
    expect(defaultStatementPeriod(new Date("2026-12-12T09:00:00Z"))).toEqual({ from: "2026-12-01", to: "2026-12-12" });
  });

  it("accepts up to 366 days and refuses longer or backwards periods", () => {
    expect(statementSchema.safeParse({ from: "2026-01-01", to: "2027-01-01", format: "pdf" }).success).toBe(true);
    expect(statementSchema.safeParse({ from: "2026-01-01", to: "2027-01-02", format: "pdf" }).success).toBe(false);
    expect(statementSchema.safeParse({ from: "2026-02-01", to: "2026-01-31", format: "csv" }).success).toBe(false);
    expect(statementSchema.safeParse({ from: "2026-02-30", to: "2026-03-01", format: "csv" }).success).toBe(false);
    expect(statementSchema.safeParse({ from: "2026-01-01", to: "2026-01-02", format: "xlsx" }).success).toBe(false);
  });
});
