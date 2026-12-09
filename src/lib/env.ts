import "server-only";

import { z } from "zod";

const serverEnvSchema = z.object({
  /** Base URL of paysplit-api, without a trailing slash. Server-side only. */
  API_URL: z.url().transform((url) => url.replace(/\/+$/, "")),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | undefined;

/** Parses the server environment once and throws a readable error on bad config. */
export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const result = serverEnvSchema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`Invalid server environment:\n${z.prettifyError(result.error)}`);
  }
  cachedEnv = result.data;
  return cachedEnv;
}
