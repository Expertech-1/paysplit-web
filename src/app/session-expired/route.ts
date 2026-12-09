import { NextResponse, type NextRequest } from "next/server";

import { clearSessionCookies } from "@/lib/auth/cookies";
import { LOGIN_PATH } from "@/lib/auth/route-access";

/**
 * Pages cannot change cookies, so a page that finds the session revoked sends
 * the browser here. It only clears this browser's cookies; it calls nothing.
 * Cross-site requests are redirected without clearing, so other sites cannot
 * sign a user out.
 */
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL(`${LOGIN_PATH}?reason=session-expired`, request.url));
  if (isFromThisSite(request)) clearSessionCookies(response.cookies);
  return response;
}

function isFromThisSite(request: NextRequest): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  return fetchSite === null || fetchSite === "same-origin" || fetchSite === "none";
}
