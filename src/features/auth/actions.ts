"use server";

import "server-only";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { login, logout, register } from "@/lib/api/auth";
import { readClientContext } from "@/lib/api/client-context";
import { clearSessionCookies, REFRESH_TOKEN_COOKIE, writeSessionCookies } from "@/lib/auth/cookies";
import { LOGIN_PATH, safeNextPath } from "@/lib/auth/route-access";

import { toFormError } from "./api-error-message";
import type { FormResult } from "./form-result";
import { loginSchema, registerSchema, type LoginInput, type RegisterInput } from "./schemas";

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

function validationError<Field extends string>(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): FormResult<Field> {
  const fieldErrors: Partial<Record<Field, string>> = {};
  for (const issue of issues) {
    const field = issue.path[0] as Field;
    fieldErrors[field] ??= issue.message;
  }
  return { status: "error", fieldErrors };
}
