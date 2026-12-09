import type { ClientContext } from "@/lib/api/http";

/**
 * Reads the browser's IP and user agent from the incoming request headers.
 * The IP comes from what our host's edge sets, never from the client-controlled
 * start of X-Forwarded-For: `x-real-ip` (set by Vercel), else the last
 * X-Forwarded-For entry, which the nearest proxy appended.
 */
export function readClientContext(headers: Headers): ClientContext {
  const lastForwardedFor = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return {
    ip: headers.get("x-real-ip")?.trim() || lastForwardedFor || undefined,
    userAgent: headers.get("user-agent") ?? undefined,
  };
}
