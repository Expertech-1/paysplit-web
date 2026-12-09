import { describe, expect, it } from "vitest";

import { loginSchema, registerSchema } from "./schemas";

const validRegistration = {
  firstName: " Ada ",
  lastName: "Obi",
  email: " ada@example.com ",
  password: "correct horse battery",
  confirmPassword: "correct horse battery",
};

describe("registerSchema", () => {
  it("accepts a valid registration and trims names and email", () => {
    const result = registerSchema.parse(validRegistration);

    expect(result.firstName).toBe("Ada");
    expect(result.email).toBe("ada@example.com");
  });

  it("rejects passwords outside 12 to 128 characters", () => {
    const short = registerSchema.safeParse({ ...validRegistration, password: "short", confirmPassword: "short" });
    const long = "a".repeat(129);
    const tooLong = registerSchema.safeParse({ ...validRegistration, password: long, confirmPassword: long });

    expect(short.success).toBe(false);
    expect(tooLong.success).toBe(false);
  });

  it("reports mismatched passwords on the confirm field", () => {
    const result = registerSchema.safeParse({ ...validRegistration, confirmPassword: "something else entirely" });

    expect(result.error?.issues).toEqual([
      expect.objectContaining({ path: ["confirmPassword"], message: "Passwords do not match." }),
    ]);
  });

  it("requires every field", () => {
    const result = registerSchema.safeParse({});

    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual(
      expect.arrayContaining(["firstName", "lastName", "email", "password", "confirmPassword"]),
    );
  });
});

describe("loginSchema", () => {
  it("does not apply the registration password policy", () => {
    expect(loginSchema.safeParse({ email: "ada@example.com", password: "short" }).success).toBe(true);
  });

  it("rejects an invalid email", () => {
    expect(loginSchema.safeParse({ email: "not-an-email", password: "x" }).success).toBe(false);
  });
});
