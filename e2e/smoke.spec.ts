import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("smoke", () => {
  test("sends signed-out visitors to sign in", async ({ page }) => {
    await page.goto("/dashboard");

    await expect(page).toHaveURL("/login?next=%2Fdashboard");
    await expect(page.getByRole("heading", { name: "Welcome back!" })).toBeVisible();
  });

  test("serves a nonce-based CSP and security headers", async ({ request }) => {
    const response = await request.get("/login");
    const headers = response.headers();

    expect(headers["content-security-policy"]).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("runs the app's scripts under the CSP", async ({ page }) => {
    const cspViolations: string[] = [];
    page.on("console", (message) => {
      if (message.text().includes("Content Security Policy")) cspViolations.push(message.text());
    });

    await page.goto("/register");
    await page.getByRole("button", { name: "Create account" }).click();

    // Client-side validation only appears if hydration ran.
    await expect(page.getByText("Enter your first name.")).toBeVisible();
    expect(cspViolations).toEqual([]);
  });

  test("explains when the API cannot be reached", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByLabel("Password", { exact: true }).fill("a password");
    await page.getByRole("button", { name: "Sign in" }).click();

    await expect(page.getByRole("alert").filter({ hasText: "We couldn't reach PaySplit" })).toBeVisible();
  });

  test("sends signed-out visitors from identity verification to sign in", async ({ page }) => {
    await page.goto("/verify");

    await expect(page).toHaveURL("/login?next=%2Fverify");
  });

  test("opens email verification links without a session and waits for a click", async ({ page }) => {
    await page.goto("/verify-email?token=abc");

    await expect(page.getByRole("heading", { name: "Verify your email" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Confirm my email" })).toBeVisible();
  });

  test("allows the camera for this site only", async ({ request }) => {
    const response = await request.get("/login");

    expect(response.headers()["permissions-policy"]).toContain("camera=(self)");
  });

  for (const path of ["/login", "/register", "/verify-email?token=abc"]) {
    test(`${path} has no detectable accessibility violations`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("main")).toBeVisible();

      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();

      expect(results.violations).toEqual([]);
    });
  }
});
