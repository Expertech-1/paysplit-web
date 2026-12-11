import { describe, expect, it } from "vitest";

import { formatMoney } from "./money";

describe("formatMoney", () => {
  it.each([
    ["2500050", "₦25,000.50"],
    ["5", "₦0.05"],
    ["0", "₦0.00"],
    ["-150", "-₦1.50"],
    // Beyond Number.MAX_SAFE_INTEGER: a float would round this.
    ["900719925474099312", "₦9,007,199,254,740,993.12"],
  ])("formats %s kobo as %s", (amountMinor, text) => {
    expect(formatMoney({ amountMinor, currency: "NGN" })).toBe(text);
  });

  it.each(["1.5", "", "1e5", "abc"])("refuses %j, which is not minor units", (amountMinor) => {
    expect(() => formatMoney({ amountMinor, currency: "NGN" })).toThrow(RangeError);
  });
});
