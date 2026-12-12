import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;
export const PASSWORD_HINT = `Use ${PASSWORD_MIN_LENGTH} to ${PASSWORD_MAX_LENGTH} characters.`;

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address.")
  .pipe(z.email("Enter a valid email address, like name@example.com."));

function requiredName(label: string) {
  return z.string().trim().min(1, `Enter your ${label}.`).max(100, `Your ${label} must be 100 characters or fewer.`);
}

export const loginSchema = z.object({
  email,
  // No length rule here: login must not hint at the password policy of an account.
  password: z.string().min(1, "Enter your password.").max(PASSWORD_MAX_LENGTH, "Email or password is incorrect."),
});

const newPassword = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Your password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH, `Your password must be ${PASSWORD_MAX_LENGTH} characters or fewer.`);

const confirmPassword = z.string().min(1, "Confirm your password.");

const passwordsMatch = {
  check: (values: { password: string; confirmPassword: string }) => values.password === values.confirmPassword,
  issue: { path: ["confirmPassword"], message: "Passwords do not match." },
};

export const registerSchema = z
  .object({
    firstName: requiredName("first name"),
    lastName: requiredName("last name"),
    email,
    password: newPassword,
    confirmPassword,
  })
  .refine(passwordsMatch.check, passwordsMatch.issue);

export type LoginInput = z.input<typeof loginSchema>;
export type LoginValues = z.output<typeof loginSchema>;
export type RegisterInput = z.input<typeof registerSchema>;
export type RegisterValues = z.output<typeof registerSchema>;

export const emailOnlySchema = z.object({ email });
export type EmailOnlyInput = z.input<typeof emailOnlySchema>;

/** The token from an emailed verification or reset link. */
export const verifyEmailTokenSchema = z.string().min(1).max(256);

export const resetPasswordSchema = z
  .object({ password: newPassword, confirmPassword })
  .refine(passwordsMatch.check, passwordsMatch.issue);
export type ResetPasswordInput = z.input<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password.").max(PASSWORD_MAX_LENGTH),
    password: newPassword,
    confirmPassword,
  })
  .refine(passwordsMatch.check, passwordsMatch.issue);
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
