import { describe, expect, it, vi } from "vitest";

import { ApiError, ApiUnavailableError } from "@/lib/api/http";

import { toFormError } from "@/lib/forms/api-form-error";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/env", () => ({ getServerEnv: () => ({ API_URL: "http://api.test" }) }));

const FIELDS = ["email", "password"] as const;

describe("toFormError", () => {
  it("uses the generic credentials message so it never reveals whether an email exists", () => {
    const result = toFormError(new ApiError(401, "INVALID_CREDENTIALS", "x"), FIELDS);

    expect(result).toEqual({ status: "error", message: "Email or password is incorrect.", fieldErrors: undefined });
  });

  it("keeps only field errors for fields the form has", () => {
    const error = new ApiError(400, "VALIDATION_ERROR", "x", { email: "Already invalid.", role: "ignored" });

    expect(toFormError(error, FIELDS)).toMatchObject({ fieldErrors: { email: "Already invalid." } });
  });

  it("says the service is unreachable for network failures and server errors", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(toFormError(new ApiUnavailableError("down"), FIELDS)).toMatchObject({
      message: expect.stringContaining("couldn't reach PaySplit"),
    });
    expect(toFormError(new ApiError(503, "INTERNAL_ERROR", "x"), FIELDS)).toMatchObject({
      message: expect.stringContaining("couldn't reach PaySplit"),
    });
  });

  it("does not blame the connection for an unknown error code", () => {
    expect(toFormError(new ApiError(403, "ACCOUNT_LOCKED", "x"), FIELDS)).toMatchObject({
      message: expect.stringContaining("Something went wrong on our side"),
    });
  });
});

describe("toFormError with form-specific messages", () => {
  it("explains a known server-side code instead of calling the service unreachable", () => {
    const error = new ApiError(503, "VERIFICATION_UNAVAILABLE", "x");

    expect(toFormError(error, FIELDS, { VERIFICATION_UNAVAILABLE: "Try again soon." })).toMatchObject({
      message: "Try again soon.",
    });
  });
});
