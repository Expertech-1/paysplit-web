import type { ClientContext } from "@/lib/api/http";

/** Reads the browser's IP and user agent from the incoming request headers. */
export function readClientContext(headers: Headers): ClientContext {
  const forwardedFor = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return {
    ip: forwardedFor || headers.get("x-real-ip") || undefined,
    userAgent: headers.get("user-agent") ?? undefined,
  };
}
