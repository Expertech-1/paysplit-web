"use server";

import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  changePassword,
  login,
  logout,
  logoutAll,
  register,
  requestPasswordReset,
  resendVerification,
  resetPassword,
  verifyEmail,
  type SessionTokens,
} from "@/lib/api/auth";
import { ApiError } from "@/lib/api/http";
import { readClientContext } from "@/lib/api/client-context";
import { clearSessionCookies, REFRESH_TOKEN_COOKIE, writeSessionCookies } from "@/lib/auth/cookies";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";
import { landingPath, LOGIN_PATH } from "@/lib/auth/route-access";

import { toFormError, validationError, withFormFieldNames } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";
import {
  changePasswordSchema,
  emailOnlySchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailTokenSchema,
  type ChangePasswordInput,
  type EmailOnlyInput,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
} from "./schemas";

type LoginField = keyof LoginInput;
type RegisterField = keyof RegisterInput;

const LOGIN_FIELDS: readonly LoginField[] = ["email", "password"];
const REGISTER_FIELDS: readonly RegisterField[] = ["firstName", "lastName", "email", "password", "confirmPassword"];

export async function loginAction(input: LoginInput, next?: string): Promise<FormResult<LoginField>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);

  let tokens: SessionTokens;
  try {
    tokens = await login(parsed.data, readClientContext(await headers()));
    writeSessionCookies(await cookies(), tokens);
  } catch (error) {
    return toFormError(error, LOGIN_FIELDS);
  }
  redirect(landingPath(tokens.user.role, next));
}

export async function registerAction(input: RegisterInput): Promise<FormResult<RegisterField>> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);

  const { firstName, lastName, email, password } = parsed.data;
  try {
    await register({ firstName, lastName, email, password }, readClientContext(await headers()));
    return { status: "success" };
  } catch (error) {
    return toFormError(error, REGISTER_FIELDS);
  }
}

const VERIFY_EMAIL_MESSAGES = {
  INVALID_TOKEN: "This link is invalid, expired or already used. Ask for a new one below.",
};

export async function verifyEmailAction(token: string): Promise<FormResult<never>> {
  const parsed = verifyEmailTokenSchema.safeParse(token);
  if (!parsed.success) return { status: "error", message: VERIFY_EMAIL_MESSAGES.INVALID_TOKEN };
  try {
    await verifyEmail(parsed.data, readClientContext(await headers()));
    return { status: "success" };
  } catch (error) {
    return toFormError(error, [], VERIFY_EMAIL_MESSAGES);
  }
}

export async function resendVerificationAction(input: EmailOnlyInput): Promise<FormResult<"email">> {
  const parsed = emailOnlySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  try {
    await resendVerification(parsed.data.email, readClientContext(await headers()));
    return { status: "success" };
  } catch (error) {
    return toFormError(error, ["email"]);
  }
}

/** Always succeeds for a well-formed email, so the form never reveals whether an account exists. */
export async function forgotPasswordAction(input: EmailOnlyInput): Promise<FormResult<"email">> {
  const parsed = emailOnlySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  try {
    await requestPasswordReset(parsed.data.email, readClientContext(await headers()));
    return { status: "success" };
  } catch (error) {
    return toFormError(error, ["email"]);
  }
}

const RESET_MESSAGES = {
  INVALID_TOKEN: "This reset link is invalid, expired or already used. Ask for a new one.",
};

/** Sets the new password; the API ends every session, so the user signs in again. */
export async function resetPasswordAction(
  token: string,
  input: ResetPasswordInput,
): Promise<FormResult<"password" | "confirmPassword">> {
  if (!verifyEmailTokenSchema.safeParse(token).success) {
    return { status: "error", message: RESET_MESSAGES.INVALID_TOKEN };
  }
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  try {
    await resetPassword({ token, password: parsed.data.password }, readClientContext(await headers()));
  } catch (error) {
    return toFormError(error, ["password"], RESET_MESSAGES);
  }
  clearSessionCookies(await cookies());
  redirect(`${LOGIN_PATH}?reason=password-changed`);
}

type ChangePasswordField = "currentPassword" | "password" | "confirmPassword";

/** The API ends every session on a password change, this one too: sign in again after. */
export async function changePasswordAction(input: ChangePasswordInput): Promise<FormResult<ChangePasswordField>> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  const caller = { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
  try {
    await changePassword({ currentPassword: parsed.data.currentPassword, newPassword: parsed.data.password }, caller);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    // A wrong current password comes back as a field error on currentPassword.
    return toFormError(withFormFieldNames(error, { newPassword: "password" }), ["currentPassword", "password"]);
  }
  clearSessionCookies(await cookies());
  redirect(`${LOGIN_PATH}?reason=password-changed`);
}

export async function logoutAction(): Promise<void> {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_TOKEN_COOKIE)?.value;
  clearSessionCookies(cookieStore);

  if (refreshToken) {
    try {
      await logout(refreshToken);
    } catch (error) {
      // The browser is signed out either way; the token expires on its own schedule.
      console.error("Logout could not revoke the session", { error: error instanceof Error ? error.name : "unknown" });
    }
  }
  redirect(LOGIN_PATH);
}

/** Signs out every device, this one too. The API refuses new requests on those sessions at once. */
export async function logoutEverywhereAction(): Promise<FormResult<never>> {
  const caller = { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
  try {
    await logoutAll(caller);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toFormError(error, []);
  }
  clearSessionCookies(await cookies());
  redirect(`${LOGIN_PATH}?reason=signed-out-everywhere`);
}
