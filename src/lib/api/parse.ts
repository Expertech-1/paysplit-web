import "server-only";

import type { z } from "zod";

import { ApiUnavailableError } from "@/lib/api/http";

/** Checks an API response body against its schema; a mismatch is treated like an unreachable API. */
export function parseOrThrow<T>(schema: z.ZodType<T>, body: unknown, operation: string): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiUnavailableError(`Unexpected ${operation} response from the API`, { cause: result.error });
  }
  return result.data;
}
