import "server-only";

import { z } from "zod";

import { getServerEnv } from "@/lib/env";

const REQUEST_TIMEOUT_MS = 10_000;
/** A year's statement is drawn on request, so give it longer. */
const DOWNLOAD_TIMEOUT_MS = 30_000;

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
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  path: `/${string}`;
  body?: unknown;
  accessToken?: string;
  client?: ClientContext;
  /** For calls that wait on a slow provider; most calls keep the default. */
  timeoutMs?: number;
};

/**
 * Calls paysplit-api from the Next.js server and returns the parsed JSON body
 * (`undefined` for 204). Callers validate the body with a Zod schema.
 */
export async function apiRequest({
  method,
  path,
  body,
  accessToken,
  client,
  timeoutMs = REQUEST_TIMEOUT_MS,
}: ApiRequest): Promise<unknown> {
  const headers = buildHeaders("application/json", body, accessToken, client);
  const response = await send(method, path, body, headers, timeoutMs);
  const payload = await readJson(response);

  if (response.ok) return payload;
  throw toApiError(response.status, payload);
}

/** A file the API generated (a receipt or statement), ready to stream to the browser. */
export type ApiFile = { body: ArrayBuffer; contentType: string; contentDisposition: string };

/**
 * GETs a file from paysplit-api, read in full within the timeout (files are small), so a slow
 * browser can never cut a half-sent file short. Errors arrive as JSON and throw like apiRequest's.
 */
export async function apiDownload({
  path,
  accessToken,
  client,
  timeoutMs = DOWNLOAD_TIMEOUT_MS,
}: Omit<ApiRequest, "method" | "body">): Promise<ApiFile> {
  const headers = buildHeaders("application/pdf, text/csv, application/json", undefined, accessToken, client);
  const response = await send("GET", path, undefined, headers, timeoutMs);
  if (!response.ok) throw toApiError(response.status, await readJson(response));

  const contentType = response.headers.get("content-type");
  const contentDisposition = response.headers.get("content-disposition");
  if (!contentType || !contentDisposition?.startsWith("attachment")) {
    throw new ApiUnavailableError(`GET ${path} did not return a file`);
  }
  try {
    return { body: await response.arrayBuffer(), contentType, contentDisposition };
  } catch (error) {
    throw new ApiUnavailableError(`GET ${path} was cut off`, { cause: error });
  }
}

function buildHeaders(accept: string, body: unknown, accessToken?: string, client?: ClientContext): Headers {
  const proxySecret = getServerEnv().PROXY_SHARED_SECRET;
  const headers = new Headers({ Accept: accept });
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

async function send(
  method: string,
  path: string,
  body: unknown,
  headers: Headers,
  timeoutMs: number,
): Promise<Response> {
  try {
    return await fetch(`${getServerEnv().API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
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
