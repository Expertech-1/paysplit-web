import "server-only";

import { z } from "zod";

import { getServerEnv } from "@/lib/env";

const REQUEST_TIMEOUT_MS = 10_000;

const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    fields: z.record(z.string(), z.string()).optional(),
  }),
});

/** The API answered with an error body (`{ error: { code, message, fields? } }`). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** The API could not be reached, timed out, or answered with something we cannot read. */
export class ApiUnavailableError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ApiUnavailableError";
  }
}

/** The browser's details, forwarded so the API can rate-limit and audit the real client. */
export type ClientContext = {
  ip?: string;
  userAgent?: string;
};

type ApiRequest = {
  method: "GET" | "POST";
  path: `/${string}`;
  body?: unknown;
  accessToken?: string;
  client?: ClientContext;
};

/**
 * Calls paysplit-api from the Next.js server and returns the parsed JSON body
 * (`undefined` for 204). Callers validate the body with a Zod schema.
 */
export async function apiRequest({ method, path, body, accessToken, client }: ApiRequest): Promise<unknown> {
  const response = await send(method, path, body, buildHeaders(body, accessToken, client, getServerEnv().PROXY_SHARED_SECRET));
  const payload = await readJson(response);

  if (response.ok) return payload;
  throw toApiError(response.status, payload);
}

function buildHeaders(body: unknown, accessToken?: string, client?: ClientContext, proxySecret?: string): Headers {
  const headers = new Headers({ Accept: "application/json" });
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  // The API believes the forwarded IP only alongside the shared secret (paysplit-api src/http/client-ip.ts).
  if (client?.ip && proxySecret) {
    headers.set("X-PaySplit-Proxy-Secret", proxySecret);
    headers.set("X-PaySplit-Client-IP", client.ip);
  }
  if (client?.userAgent) headers.set("User-Agent", client.userAgent);
  return headers;
}

async function send(method: string, path: string, body: unknown, headers: Headers): Promise<Response> {
  try {
    return await fetch(`${getServerEnv().API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new ApiUnavailableError(`${method} ${path} failed before a response`, { cause: error });
  }
}

async function readJson(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  try {
    return await response.json();
  } catch (error) {
    throw new ApiUnavailableError(`Unreadable response body (HTTP ${response.status})`, { cause: error });
  }
}

function toApiError(status: number, payload: unknown): Error {
  const parsed = apiErrorBodySchema.safeParse(payload);
  if (!parsed.success) return new ApiUnavailableError(`Unexpected error body (HTTP ${status})`);
  const { code, message, fields } = parsed.data.error;
  return new ApiError(status, code, message, fields);
}
