import "server-only";

import { headers } from "next/headers";
import { notFound } from "next/navigation";

import { readClientContext } from "@/lib/api/client-context";
import { ApiError } from "@/lib/api/http";
import { requireAccessToken, requireAdmin } from "@/lib/auth/session";

/**
 * Who is calling the admin API, for a page. Checks the role here too: a page renders alongside
 * its layout, so the layout's check alone would not stop the page's API calls.
 */
export async function adminCaller() {
  await requireAdmin();
  return { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
}

/** A record that is missing, or an id that can't exist, shows the 404 page. */
export async function orNotFound<T>(load: Promise<T>): Promise<T> {
  try {
    return await load;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}
