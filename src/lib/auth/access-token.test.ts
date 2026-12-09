import { describe, expect, it } from "vitest";

import { isNearExpiry, readAccessTokenClaims } from "./access-token";

function tokenWith(payload: unknown): string {
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "EdDSA" })}.${encode(payload)}.signature`;
}

describe("readAccessTokenClaims", () => {
  it("reads exp and role from the payload", () => {
    expect(readAccessTokenClaims(tokenWith({ sub: "u1", exp: 1_000, role: "admin" }))).toEqual({
      exp: 1_000,
      role: "admin",
    });
  });

  it.each([
    ["an empty string", ""],
    ["a token without a payload", "header"],
    ["a payload that is not JSON", "header.not-json.signature"],
    ["an unknown role", tokenWith({ exp: 1_000, role: "owner" })],
    ["a missing exp", tokenWith({ role: "user" })],
  ])("returns null for %s", (_case, token) => {
    expect(readAccessTokenClaims(token)).toBeNull();
  });
});

describe("isNearExpiry", () => {
  const now = 10_000;

  it("is false while more than a minute is left", () => {
    expect(isNearExpiry({ exp: now + 61, role: "user" }, now)).toBe(false);
  });

  it("is true within the last minute and after expiry", () => {
    expect(isNearExpiry({ exp: now + 60, role: "user" }, now)).toBe(true);
    expect(isNearExpiry({ exp: now - 1, role: "user" }, now)).toBe(true);
  });
});
