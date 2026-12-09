import { NextResponse, type NextRequest } from "next/server";

import {
  ACCESS_TOKEN_COOKIE,
  clearSessionCookies,
  REFRESH_TOKEN_COOKIE,
  writeSessionCookies,
} from "@/lib/auth/cookies";
import { resolveProxySession, type ProxySession } from "@/lib/auth/proxy-session";
import { decideNavigation, routeAccess } from "@/lib/auth/route-access";
import { buildContentSecurityPolicy, createNonce } from "@/lib/security/csp";

/**
 * Runs before every page request:
 * 1. builds a per-request nonce CSP,
 * 2. refreshes the access token when it is near expiry,
 * 3. redirects away from pages the session cannot open (pages and the API check again).
 */
export async function proxy(request: NextRequest) {
  const nonce = createNonce();
  const contentSecurityPolicy = buildContentSecurityPolicy(nonce, process.env.NODE_ENV === "development");
  const session = await resolveProxySession(request);
  const { pathname, search } = request.nextUrl;
  const decision = decideNavigation(routeAccess(pathname), session.role, `${pathname}${search}`);

  const response =
    decision.type === "redirect"
      ? NextResponse.redirect(new URL(decision.to, request.url))
      : NextResponse.next({ request: { headers: forwardedHeaders(request, session, nonce, contentSecurityPolicy) } });

  response.headers.set("Content-Security-Policy", contentSecurityPolicy);
  persistSession(response, session);
  return response;
}

/** Request headers for the page render: the nonce, the CSP, and rotated tokens if any. */
function forwardedHeaders(
  request: NextRequest,
  session: ProxySession,
  nonce: string,
  contentSecurityPolicy: string,
): Headers {
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", contentSecurityPolicy);

  if (session.status === "refreshed") {
    request.cookies.set(ACCESS_TOKEN_COOKIE, session.tokens.accessToken);
    request.cookies.set(REFRESH_TOKEN_COOKIE, session.tokens.refreshToken);
    headers.set("cookie", request.cookies.toString());
  }
  return headers;
}

function persistSession(response: NextResponse, session: ProxySession): void {
  if (session.status === "refreshed") writeSessionCookies(response.cookies, session.tokens);
  if (session.status === "ended") clearSessionCookies(response.cookies);
}

export const config = {
  matcher: [
    {
      // Pages only: skip API routes, build assets and root metadata files.
      source: "/((?!api/|_next/static/|_next/image|favicon\\.ico$|robots\\.txt$|sitemap\\.xml$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
