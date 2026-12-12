import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError, ApiUnavailableError, type ApiFile } from "@/lib/api/http";
import { getAccessToken } from "@/lib/auth/session";

import { serveDownload } from "./downloads";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth/session", () => ({ getAccessToken: vi.fn(), SESSION_EXPIRED_PATH: "/session-expired" }));

const request = () =>
  new NextRequest("https://app.example/transactions/t1/receipt", { headers: { "x-real-ip": "203.0.113.9" } });

const pdf = (): ApiFile => ({
  body: new TextEncoder().encode("%PDF-1.7").buffer as ArrayBuffer,
  contentType: "application/pdf",
  contentDisposition: "attachment; filename=paysplit-receipt-t1.pdf",
});

describe("serveDownload", () => {
  beforeEach(() => {
    vi.mocked(getAccessToken).mockResolvedValue("access-token");
  });

  it("streams the file with the API's headers and no caching", async () => {
    const load = vi.fn().mockResolvedValue(pdf());
    const response = await serveDownload(request(), "/transactions/t1", load);

    expect(load).toHaveBeenCalledWith({
      accessToken: "access-token",
      client: { ip: "203.0.113.9", userAgent: undefined },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/pdf");
    expect(response.headers.get("content-disposition")).toBe("attachment; filename=paysplit-receipt-t1.pdf");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.text()).toBe("%PDF-1.7");
  });

  it.each([
    [new ApiError(409, "RECEIPT_UNAVAILABLE", "Not yet"), "/transactions/t1?downloadError=not_ready"],
    [new ApiError(429, "RATE_LIMITED", "Slow down"), "/transactions/t1?downloadError=too_many"],
    [new ApiError(400, "VALIDATION_ERROR", "Bad"), "/transactions/t1?downloadError=unavailable"],
    [new ApiError(404, "NOT_FOUND", "Nope"), "/transactions/t1"],
    [new ApiUnavailableError("down"), "/transactions/t1?downloadError=unavailable"],
    [new ApiError(401, "UNAUTHENTICATED", "Expired"), "/session-expired"],
  ])("sends the browser back when there is no file (%s)", async (error, location) => {
    const response = await serveDownload(request(), "/transactions/t1", () => Promise.reject(error));
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe(`https://app.example${location}`);
  });

  it("explains a bad request the user can fix", async () => {
    const error = new ApiError(400, "VALIDATION_ERROR", "Bad");
    const response = await serveDownload(request(), "/transactions", () => Promise.reject(error), "invalid");
    expect(response.headers.get("location")).toBe("https://app.example/transactions?downloadError=invalid");
  });

  it("sends a signed-out browser to sign in without calling the API", async () => {
    vi.mocked(getAccessToken).mockResolvedValue(null);
    const load = vi.fn();
    const response = await serveDownload(request(), "/transactions/t1", load);
    expect(response.headers.get("location")).toBe("https://app.example/session-expired");
    expect(load).not.toHaveBeenCalled();
  });
});
