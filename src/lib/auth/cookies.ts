import type { NextResponse } from "next/server";

import type { SessionTokens } from "@/lib/api/auth";

export const ACCESS_TOKEN_COOKIE = "__Host-ps_at";
export const REFRESH_TOKEN_COOKIE = "__Host-ps_rt";

/** Anything that can set cookies: `cookies()` in Server Actions and `NextResponse.cookies` in the proxy. */
export type CookieWriter = Pick<NextResponse["cookies"], "set" | "delete">;

const baseOptions = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;

export function writeSessionCookies(cookies: CookieWriter, tokens: SessionTokens, now = Date.now()): void {
  cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, {
    ...baseOptions,
    maxAge: secondsUntil(tokens.accessTokenExpiresAt, now),
  });
  cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, {
    ...baseOptions,
    maxAge: secondsUntil(tokens.refreshTokenExpiresAt, now),
  });
}

export function clearSessionCookies(cookies: CookieWriter): void {
  cookies.delete({ name: ACCESS_TOKEN_COOKIE, ...baseOptions });
  cookies.delete({ name: REFRESH_TOKEN_COOKIE, ...baseOptions });
}

function secondsUntil(isoDate: string, now: number): number {
  return Math.max(0, Math.floor((Date.parse(isoDate) - now) / 1000));
}
