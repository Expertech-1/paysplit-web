import "server-only";

import { NextResponse, type NextRequest } from "next/server";

import { readClientContext } from "@/lib/api/client-context";
import { ApiError, ApiUnavailableError, type ApiFile, type ClientContext } from "@/lib/api/http";
import { getAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";

import type { DownloadError } from "./statement";

type Caller = { accessToken: string; client: ClientContext };

const ERROR_BY_STATUS: Partial<Record<number, DownloadError>> = {
  409: "not_ready",
  429: "too_many",
};

/** Sends the browser back to `returnTo`, with the reason a download did not happen. */
export function backWithError(request: NextRequest, returnTo: string, reason?: DownloadError): NextResponse {
  const url = new URL(returnTo, request.url);
  if (reason) url.searchParams.set("downloadError", reason);
  return NextResponse.redirect(url, 303);
}

/**
 * Streams a file the API generated (receipt or statement) to the browser as a download. When
 * there is no file, the browser goes back to `returnTo` with a reason the page explains.
 */
export async function serveDownload(
  request: NextRequest,
  returnTo: string,
  load: (caller: Caller) => Promise<ApiFile>,
  /** What a 400 means for this download, if the user can fix it. */
  badRequest?: DownloadError,
): Promise<Response> {
  const back = (reason?: DownloadError) => backWithError(request, returnTo, reason);

  const accessToken = await getAccessToken();
  if (!accessToken) return NextResponse.redirect(new URL(SESSION_EXPIRED_PATH, request.url), 303);

  try {
    const file = await load({
      accessToken,
      client: readClientContext(request.headers),
    });
    return new Response(file.body, {
      headers: {
        "Content-Type": file.contentType,
        "Content-Disposition": file.contentDisposition,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return NextResponse.redirect(new URL(SESSION_EXPIRED_PATH, request.url), 303);
    }
    // A transaction that is not the user's: its page shows "not found".
    if (error instanceof ApiError && error.status === 404) return back();
    if (error instanceof ApiError && error.status === 400) return back(badRequest ?? "unavailable");
    if (error instanceof ApiError) return back(ERROR_BY_STATUS[error.status] ?? "unavailable");
    if (error instanceof ApiUnavailableError) return back("unavailable");
    throw error;
  }
}
