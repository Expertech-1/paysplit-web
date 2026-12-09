import { z } from "zod";

const claimsSchema = z.object({
  exp: z.number().int(),
  role: z.enum(["user", "admin"]),
});

export type AccessTokenClaims = z.infer<typeof claimsSchema>;

const REFRESH_WINDOW_SECONDS = 60;

/**
 * Reads the claims of our access token WITHOUT verifying its signature. Only for
 * routing decisions (when to refresh, which pages to offer); the API verifies the
 * token on every request and stays the real gate.
 */
export function readAccessTokenClaims(token: string): AccessTokenClaims | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const json: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const result = claimsSchema.safeParse(json);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

/** True when the token has expired or expires within the refresh window. */
export function isNearExpiry(claims: AccessTokenClaims, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  return claims.exp - nowSeconds <= REFRESH_WINDOW_SECONDS;
}
