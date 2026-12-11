"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

import { readClientContext } from "@/lib/api/client-context";
import { ApiError } from "@/lib/api/http";
import { runSplit, type SplitExecution } from "@/lib/api/splits";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";
import { toFormError } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";

import { SPLIT_RUN_ERROR_MESSAGES } from "./messages";
import { splitPath, SPLITS_PATH } from "./paths";

const idempotencyKeySchema = z.uuid();

/**
 * FR-19 Run Now. The key is made in the browser when the user opens the review, so a double
 * click or a retry returns the same run instead of splitting twice. Opens the run on success.
 */
export async function runSplitAction(idempotencyKey: string): Promise<FormResult<never>> {
  if (!idempotencyKeySchema.safeParse(idempotencyKey).success) {
    return { status: "error", message: "Refresh the page, then try again." };
  }
  const caller = { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
  let execution: SplitExecution;
  try {
    execution = await runSplit(idempotencyKey, caller);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toFormError(error, [], SPLIT_RUN_ERROR_MESSAGES);
  }
  revalidatePath(SPLITS_PATH, "layout");
  revalidatePath("/dashboard");
  revalidatePath("/destinations");
  redirect(splitPath(execution.id));
}
