import "server-only";

import { z } from "zod";

import { apiRequest, type ClientContext } from "@/lib/api/http";
import { parseOrThrow } from "@/lib/api/parse";
import type { components } from "@/lib/api/schema";

// Runtime checks on what the API returns, typed against the generated spec so they cannot drift.
export const userSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  role: z.enum(["user", "admin"]),
  emailVerified: z.boolean(),
  country: z.enum(["NG"]).nullable(),
  phoneNumber: z.string().nullable(),
  activityEmails: z.boolean(),
}) satisfies z.ZodType<components["schemas"]["User"]>;

const sessionTokensSchema = z.object({
  accessToken: z.string().min(1),
  accessTokenExpiresAt: z.iso.datetime({ offset: true }),
  refreshToken: z.string().min(1),
  refreshTokenExpiresAt: z.iso.datetime({ offset: true }),
  user: userSchema,
});

export type User = z.infer<typeof userSchema>;
export type SessionTokens = z.infer<typeof sessionTokensSchema>;

type Caller = { accessToken: string; client: ClientContext };

export type Credentials = { email: string; password: string };
export type Registration = { firstName: string; lastName: string; email: string; password: string };

export async function login(credentials: Credentials, client: ClientContext): Promise<SessionTokens> {
  const body = await apiRequest({ method: "POST", path: "/v1/auth/login", body: credentials, client });
  return parseOrThrow(sessionTokensSchema, body, "login");
}

export async function refreshSession(refreshToken: string, client: ClientContext): Promise<SessionTokens> {
  const body = await apiRequest({ method: "POST", path: "/v1/auth/refresh", body: { refreshToken }, client });
  return parseOrThrow(sessionTokensSchema, body, "refresh");
}

export async function register(registration: Registration, client: ClientContext): Promise<void> {
  await apiRequest({ method: "POST", path: "/v1/auth/register", body: registration, client });
}

export async function logout(refreshToken: string): Promise<void> {
  await apiRequest({ method: "POST", path: "/v1/auth/logout", body: { refreshToken } });
}

export async function verifyEmail(token: string, client: ClientContext): Promise<void> {
  await apiRequest({ method: "POST", path: "/v1/auth/verify-email", body: { token }, client });
}

export async function resendVerification(email: string, client: ClientContext): Promise<void> {
  await apiRequest({ method: "POST", path: "/v1/auth/resend-verification", body: { email }, client });
}

export async function getMe(accessToken: string): Promise<User> {
  const body = await apiRequest({ method: "GET", path: "/v1/me", accessToken });
  return parseOrThrow(userSchema, body, "me");
}

/** Turns the salary-received and transfer-sent emails on or off. */
export async function updateNotifications(activityEmails: boolean, caller: Caller): Promise<User> {
  const body = await apiRequest({ method: "PUT", path: "/v1/me/notifications", body: { activityEmails }, ...caller });
  return parseOrThrow(userSchema, body, "notifications");
}

/** Ends every session of the caller, this one included. */
export async function logoutAll(caller: Caller): Promise<void> {
  await apiRequest({ method: "POST", path: "/v1/auth/logout-all", ...caller });
}

export async function requestPasswordReset(email: string, client: ClientContext): Promise<void> {
  await apiRequest({ method: "POST", path: "/v1/auth/forgot-password", body: { email }, client });
}

export async function resetPassword(reset: { token: string; password: string }, client: ClientContext): Promise<void> {
  await apiRequest({ method: "POST", path: "/v1/auth/reset-password", body: reset, client });
}

/** Ends every session, this one included: the caller signs in again. */
export async function changePassword(
  passwords: { currentPassword: string; newPassword: string },
  caller: Caller,
): Promise<void> {
  await apiRequest({ method: "POST", path: "/v1/auth/change-password", body: passwords, ...caller });
}
