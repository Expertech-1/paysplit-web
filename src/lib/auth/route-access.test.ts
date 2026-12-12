import { describe, expect, it } from "vitest";

import { decideNavigation, landingPath, routeAccess, safeNextPath } from "./route-access";

describe("routeAccess", () => {
  it.each([
    ["/login", "guest"],
    ["/register", "guest"],
    ["/forgot-password", "guest"],
    ["/reset-password", "public"],
    ["/session-expired", "public"],
    ["/verify-email", "public"],
    ["/verify", "user"],
    ["/admin", "admin"],
    ["/admin/users", "admin"],
    ["/administrator", "user"],
    ["/dashboard", "user"],
    ["/anything-new", "user"],
  ] as const)("%s is %s", (path, access) => {
    expect(routeAccess(path)).toBe(access);
  });
});

describe("decideNavigation", () => {
  it("sends anonymous visitors to sign in and remembers where they were going", () => {
    expect(decideNavigation("user", null, "/dashboard?tab=1")).toEqual({
      type: "redirect",
      to: "/login?next=%2Fdashboard%3Ftab%3D1",
    });
  });

  it("sends signed-in users away from the sign-in pages", () => {
    expect(decideNavigation("guest", "user", "/login")).toEqual({ type: "redirect", to: "/dashboard" });
  });

  it("keeps admins on their own dashboard", () => {
    expect(decideNavigation("guest", "admin", "/login")).toEqual({ type: "redirect", to: "/admin" });
    expect(decideNavigation("user", "admin", "/dashboard")).toEqual({ type: "redirect", to: "/admin" });
  });

  it("keeps non-admins out of the admin area", () => {
    expect(decideNavigation("admin", "user", "/admin")).toEqual({ type: "redirect", to: "/dashboard" });
    expect(decideNavigation("admin", null, "/admin")).toEqual({ type: "redirect", to: "/login?next=%2Fadmin" });
  });

  it("allows matching sessions and public pages", () => {
    expect(decideNavigation("admin", "admin", "/admin")).toEqual({ type: "allow" });
    expect(decideNavigation("user", "user", "/dashboard")).toEqual({ type: "allow" });
    expect(decideNavigation("guest", null, "/login")).toEqual({ type: "allow" });
    expect(decideNavigation("public", null, "/session-expired")).toEqual({ type: "allow" });
  });
});

describe("landingPath", () => {
  it("opens the requested page when the role may open it", () => {
    expect(landingPath("user", "/rules")).toBe("/rules");
    expect(landingPath("admin", "/admin/users?search=ada")).toBe("/admin/users?search=ada");
  });

  it("otherwise starts at the role's home", () => {
    expect(landingPath("admin", undefined)).toBe("/admin");
    expect(landingPath("admin", "/dashboard")).toBe("/admin");
    expect(landingPath("user", "/admin")).toBe("/dashboard");
    expect(landingPath("user", "https://evil.example")).toBe("/dashboard");
  });
});

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/dashboard?tab=1")).toBe("/dashboard?tab=1");
  });

  it.each([
    undefined,
    null,
    "",
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "dashboard",
  ])(
    "falls back to the dashboard for %s",
    (next) => {
      expect(safeNextPath(next)).toBe("/dashboard");
    },
  );
});
