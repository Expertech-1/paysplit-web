"use server";

import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { login, logout, register, resendVerification, verifyEmail } from "@/lib/api/auth";
import { readClientContext } from "@/lib/api/client-context";
import { clearSessionCookies, REFRESH_TOKEN_COOKIE, writeSessionCookies } from "@/lib/auth/cookies";
import { LOGIN_PATH, safeNextPath } from "@/lib/auth/route-access";

import { toFormError, validationError } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";
import {
  emailOnlySchema,
  loginSchema,
  registerSchema,
  verifyEmailTokenSchema,
  type EmailOnlyInput,
  type LoginInput,
  type RegisterInput,
} from "./schemas";

type LoginField = keyof LoginInput;
type RegisterField = keyof RegisterInput;

const LOGIN_FIELDS: readonly LoginField[] = ["email", "password"];
const REGISTER_FIELDS: readonly RegisterField[] = ["firstName", "lastName", "email", "password", "confirmPassword"];

export async function loginAction(input: LoginInput, next?: string): Promise<FormResult<LoginField>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);

  try {
    const tokens = await login(parsed.data, readClientContext(await headers()));
    writeSessionCookies(await cookies(), tokens);
  } catch (error) {
    return toFormError(error, LOGIN_FIELDS);
  }
  redirect(safeNextPath(next));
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
