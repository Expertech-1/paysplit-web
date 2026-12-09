export type RouteAccess = "public" | "guest" | "user" | "admin";

export type SessionRole = "user" | "admin";

export type NavigationDecision = { type: "allow" } | { type: "redirect"; to: string };

export const HOME_PATH = "/dashboard";
export const LOGIN_PATH = "/login";

const GUEST_ONLY_PATHS = new Set(["/login", "/register"]);
const PUBLIC_PATHS = new Set(["/session-expired"]);

/** Who may open a path. Anything not listed needs a signed-in user (deny by default). */
export function routeAccess(pathname: string): RouteAccess {
  if (PUBLIC_PATHS.has(pathname)) return "public";
  if (GUEST_ONLY_PATHS.has(pathname)) return "guest";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
  return "user";
}

/**
 * Optimistic routing check from the session cookie. Pages and the API check
 * again; this only saves a round trip to a page the user cannot open.
 */
export function decideNavigation(
  access: RouteAccess,
  role: SessionRole | null,
  requestedPath: string,
): NavigationDecision {
  if (access === "public") return { type: "allow" };
  if (access === "guest") return role ? { type: "redirect", to: HOME_PATH } : { type: "allow" };
  if (!role) return { type: "redirect", to: `${LOGIN_PATH}?next=${encodeURIComponent(requestedPath)}` };
  if (access === "admin" && role !== "admin") return { type: "redirect", to: HOME_PATH };
  return { type: "allow" };
}

/** Accepts only same-site relative paths, so a `next` parameter cannot redirect off-site. */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return HOME_PATH;
  return next;
}
