import "server-only";

import { z } from "zod";

import { apiRequest, ApiUnavailableError, type ClientContext } from "@/lib/api/http";

// Runtime checks on what the API returns. Replace with the generated OpenAPI
// client (`pnpm api:types`) once paysplit-api publishes its spec.
const userSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string(),
  role: z.enum(["user", "admin"]),
  emailVerified: z.boolean(),
});

const sessionTokensSchema = z.object({
  accessToken: z.string().min(1),
  accessTokenExpiresAt: z.iso.datetime({ offset: true }),
  refreshToken: z.string().min(1),
  refreshTokenExpiresAt: z.iso.datetime({ offset: true }),
  user: userSchema,
});

export type User = z.infer<typeof userSchema>;
export type SessionTokens = z.infer<typeof sessionTokensSchema>;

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

export async function getMe(accessToken: string): Promise<User> {
  const body = await apiRequest({ method: "GET", path: "/v1/me", accessToken });
  return parseOrThrow(userSchema, body, "me");
}

function parseOrThrow<T>(schema: z.ZodType<T>, body: unknown, operation: string): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiUnavailableError(`Unexpected ${operation} response from the API`, { cause: result.error });
  }
  return result.data;
}
