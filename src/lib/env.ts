import "server-only";

import { z } from "zod";

const serverEnvSchema = z
  .object({
    /** Base URL of paysplit-api, without a trailing slash. Server-side only. */
    API_URL: z.url().transform((url) => url.replace(/\/+$/, "")),
    /**
     * Shared with paysplit-api. Sent with the browser's IP so the API can rate-limit each
     * browser instead of this server. Required on Vercel production.
     */
    PROXY_SHARED_SECRET: z.string().min(32).optional(),
    VERCEL_ENV: z.string().optional(),
  })
  .superRefine((env, ctx) => {
    if (env.VERCEL_ENV === "production" && !env.PROXY_SHARED_SECRET) {
      ctx.addIssue({ code: "custom", path: ["PROXY_SHARED_SECRET"], message: "required in production" });
    }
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
