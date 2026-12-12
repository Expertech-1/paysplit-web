import { describe, expect, it } from "vitest";

import { basisPointsToPercent, koboToNairaInput, nairaToKobo, percentToBasisPoints } from "./money-input";

describe("nairaToKobo", () => {
  it.each([
    ["5000", "500000"],
    ["5,000.5", "500050"],
    ["0.01", "1"],
    [" 12.30 ", "1230"],
    ["0", "0"],
  ])("%s → %s kobo", (input, kobo) => {
    expect(nairaToKobo(input)).toBe(kobo);
  });

  it.each(["", "abc", "1.234", "-5", "1e3", "12.", ".5"])("rejects %j", (input) => {
    expect(nairaToKobo(input)).toBeNull();
  });

  it("round-trips with koboToNairaInput", () => {
    expect(koboToNairaInput("500050")).toBe("5000.50");
    expect(koboToNairaInput("1")).toBe("0.01");
    expect(nairaToKobo(koboToNairaInput("123456789"))).toBe("123456789");
  });
});

describe("percentToBasisPoints", () => {
  it.each([
    ["25", 2500],
    ["12.5", 1250],
    ["0.01", 1],
    ["100", 10000],
    ["7.25%", 725],
  ])("%s%% → %i bps", (input, bps) => {
    expect(percentToBasisPoints(input)).toBe(bps);
  });

  it.each(["", "ten", "1.234", "-3"])("rejects %j", (input) => {
    expect(percentToBasisPoints(input)).toBeNull();
  });

  it("shows basis points as a percentage", () => {
    expect(basisPointsToPercent(2500)).toBe("25");
    expect(basisPointsToPercent(1250)).toBe("12.5");
    expect(basisPointsToPercent(1)).toBe("0.01");
  });
});
