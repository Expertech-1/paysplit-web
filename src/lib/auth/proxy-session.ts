import "server-only";

import type { NextRequest } from "next/server";

import { refreshSession, type SessionTokens } from "@/lib/api/auth";
import { readClientContext } from "@/lib/api/client-context";
import { ApiError } from "@/lib/api/http";
import { isNearExpiry, readAccessTokenClaims } from "@/lib/auth/access-token";
import { ACCESS_TOKEN_COOKIE, REFRESH_TOKEN_COOKIE } from "@/lib/auth/cookies";
import type { SessionRole } from "@/lib/auth/route-access";

/**
 * - active: the access token is fresh.
 * - refreshed: the token was rotated; the proxy must write the new cookies.
 * - ended: the API rejected the refresh token; the proxy must clear the cookies.
 * - anonymous: no usable session (no cookies, or the API was unreachable).
 */
export type ProxySession =
  | { status: "active"; role: SessionRole }
  | { status: "refreshed"; role: SessionRole; tokens: SessionTokens }
  | { status: "ended"; role: null }
  | { status: "anonymous"; role: null };

/**
 * Refresh tokens are single use: presenting a rotated one revokes the session.
 * Requests carrying the same refresh token share one refresh call, and its result
 * stays reusable for a short grace period, because a request sent before the
 * browser stored the rotated cookie still carries the old token.
 * Scope: one server instance.
 */
const ROTATION_GRACE_MS = 30_000;
const refreshes = new Map<string, Promise<SessionTokens>>();

export async function resolveProxySession(request: NextRequest): Promise<ProxySession> {
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
  const claims = accessToken ? readAccessTokenClaims(accessToken) : null;

  if (claims && !isNearExpiry(claims)) return { status: "active", role: claims.role };
  if (!refreshToken) return { status: "anonymous", role: null };

  try {
    const tokens = await refreshOnce(refreshToken, request);
    return { status: "refreshed", role: tokens.user.role, tokens };
  } catch (error) {
    if (isRejectedRefreshToken(error)) return { status: "ended", role: null };
    // API unreachable: keep the cookies so the next request can try again.
    console.error("Session refresh failed", { error: error instanceof Error ? error.name : "unknown" });
    return { status: "anonymous", role: null };
  }
}

function refreshOnce(refreshToken: string, request: NextRequest): Promise<SessionTokens> {
  const shared = refreshes.get(refreshToken);
  if (shared) return shared;

  const refresh = refreshSession(refreshToken, readClientContext(request.headers));
  refreshes.set(refreshToken, refresh);
  refresh.then(
    () => setTimeout(() => refreshes.delete(refreshToken), ROTATION_GRACE_MS).unref(),
    () => refreshes.delete(refreshToken),
  );
  return refresh;
}

/** The API refused the token itself (any 4xx except rate limiting), so the session is over. */
function isRejectedRefreshToken(error: unknown): boolean {
  return error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 429;
}
