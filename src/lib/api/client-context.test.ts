import { describe, expect, it } from "vitest";

import { readClientContext } from "./client-context";

describe("readClientContext", () => {
  it("prefers the edge-set x-real-ip", () => {
    const headers = new Headers({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "1.2.3.4, 203.0.113.7" });

    expect(readClientContext(headers).ip).toBe("203.0.113.7");
  });

  it("ignores client-supplied X-Forwarded-For entries and uses the one the nearest proxy appended", () => {
    const headers = new Headers({ "x-forwarded-for": "1.2.3.4, 198.51.100.9", "user-agent": "Browser/1.0" });

    expect(readClientContext(headers)).toEqual({ ip: "198.51.100.9", userAgent: "Browser/1.0" });
  });

  it("returns nothing it does not know", () => {
    expect(readClientContext(new Headers())).toEqual({ ip: undefined, userAgent: undefined });
  });
});
