import "server-only";

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";

import { getMe, type User } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/http";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/cookies";

/** Path of the route handler that clears a dead session and sends the user to sign in. */
export const SESSION_EXPIRED_PATH = "/session-expired";

/** The access token for server-side API calls, or null when signed out. */
export async function getAccessToken(): Promise<string | null> {
  return (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value ?? null;
}

/** For Server Actions: the access token, or a trip through sign-out to the login page. */
export async function requireAccessToken(): Promise<string> {
  const accessToken = await getAccessToken();
  if (!accessToken) redirect(SESSION_EXPIRED_PATH);
  return accessToken;
}

/** The signed-in user, or null when there is no valid session. Fetched once per request. */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const accessToken = await getAccessToken();
  if (!accessToken) return null;

  try {
    return await getMe(accessToken);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
});

/** For pages that need a user. A missing or revoked session goes through sign-out to the login page. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(SESSION_EXPIRED_PATH);
  return user;
}

/** For admin pages. Non-admins get a 404 so the admin area is not advertised. */
export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin") notFound();
  return user;
}
