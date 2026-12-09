import { describe, expect, it } from "vitest";

import { buildContentSecurityPolicy, createNonce } from "./csp";

describe("buildContentSecurityPolicy", () => {
  it("allows scripts and style elements only with the request nonce", () => {
    const policy = buildContentSecurityPolicy("abc123", false);

    expect(policy).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(policy).toContain("style-src 'self' 'nonce-abc123'");
    expect(policy).not.toContain("unsafe-eval");
  });

  it("blocks framing, plugins and off-site form posts", () => {
    const policy = buildContentSecurityPolicy("n", false);

    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("form-action 'self'");
    expect(policy).toContain("upgrade-insecure-requests");
  });

  it("allows eval only in development, for React's debugging tools", () => {
    expect(buildContentSecurityPolicy("n", true)).toContain("'unsafe-eval'");
    expect(buildContentSecurityPolicy("n", true)).not.toContain("upgrade-insecure-requests");
  });
});

describe("createNonce", () => {
  it("returns a different base64 value each time", () => {
    const first = createNonce();

    expect(first).toMatch(/^[A-Za-z0-9+/]+=*$/);
    expect(createNonce()).not.toBe(first);
  });
});
