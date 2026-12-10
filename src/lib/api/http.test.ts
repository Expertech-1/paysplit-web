import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const SECRET = "s".repeat(40);

async function sentHeaders(env: Record<string, string>): Promise<Headers> {
  vi.resetModules();
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetchMock);
  const { apiRequest } = await import("./http");
  await apiRequest({ method: "GET", path: "/v1/me", client: { ip: "203.0.113.7" } });
  const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
  return new Headers(init.headers);
}

describe("apiRequest client IP forwarding", () => {
  beforeEach(() => {
    vi.stubEnv("API_URL", "https://api.example.com");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends the browser IP with the shared secret", async () => {
    const headers = await sentHeaders({ PROXY_SHARED_SECRET: SECRET });
    expect(headers.get("X-PaySplit-Proxy-Secret")).toBe(SECRET);
    expect(headers.get("X-PaySplit-Client-IP")).toBe("203.0.113.7");
    expect(headers.get("X-Forwarded-For")).toBeNull();
  });

  it("sends no IP headers without a secret", async () => {
    const headers = await sentHeaders({});
    expect(headers.get("X-PaySplit-Client-IP")).toBeNull();
    expect(headers.get("X-PaySplit-Proxy-Secret")).toBeNull();
  });

  it("refuses to run on Vercel production without the secret", async () => {
    await expect(sentHeaders({ VERCEL_ENV: "production" })).rejects.toThrow(/PROXY_SHARED_SECRET/);
  });
});
