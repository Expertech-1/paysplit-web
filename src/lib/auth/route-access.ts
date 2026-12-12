export type RouteAccess = "public" | "guest" | "user" | "admin";

export type SessionRole = "user" | "admin";

export type NavigationDecision = { type: "allow" } | { type: "redirect"; to: string };

export const HOME_PATH = "/dashboard";
export const ADMIN_HOME_PATH = "/admin";
export const LOGIN_PATH = "/login";

const GUEST_ONLY_PATHS = new Set(["/login", "/register", "/forgot-password"]);
// Email links open these whether or not the browser is signed in.
const PUBLIC_PATHS = new Set(["/session-expired", "/verify-email", "/reset-password"]);

/** Where a role starts: admins have their own dashboard, separate from customers' (FR-29). */
export function homePathFor(role: SessionRole): string {
  return role === "admin" ? ADMIN_HOME_PATH : HOME_PATH;
}

const isAdminPath = (path: string) => path === ADMIN_HOME_PATH || path.startsWith(`${ADMIN_HOME_PATH}/`);

/** Who may open a path. Anything not listed needs a signed-in user (deny by default). */
export function routeAccess(pathname: string): RouteAccess {
  if (PUBLIC_PATHS.has(pathname)) return "public";
  if (GUEST_ONLY_PATHS.has(pathname)) return "guest";
  if (isAdminPath(pathname)) return "admin";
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
  if (access === "guest") return role ? { type: "redirect", to: homePathFor(role) } : { type: "allow" };
  if (!role) return { type: "redirect", to: `${LOGIN_PATH}?next=${encodeURIComponent(requestedPath)}` };
  if (access === "admin" && role !== "admin") return { type: "redirect", to: HOME_PATH };
  if (access === "user" && role === "admin") return { type: "redirect", to: ADMIN_HOME_PATH };
  return { type: "allow" };
}

/** After sign-in: the requested page when the role may open it, else the role's home. */
export function landingPath(role: SessionRole, next: string | null | undefined): string {
  const requested = next ? safeNextPath(next) : null;
  if (requested && isAdminPath(new URL(requested, INTERNAL_ORIGIN).pathname) === (role === "admin")) {
    return requested;
  }
  return homePathFor(role);
}

const INTERNAL_ORIGIN = "http://paysplit.internal";

/**
 * Accepts only paths on this site, so a `next` parameter cannot redirect off-site.
 * Parses like a browser does (which strips tabs and newlines, so a prefix check
 * would let "/\t/evil.example" through) and requires the origin to stay the same.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next?.startsWith("/")) return HOME_PATH;
  try {
    const url = new URL(next, INTERNAL_ORIGIN);
    if (url.origin !== INTERNAL_ORIGIN) return HOME_PATH;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return HOME_PATH;
  }
}
