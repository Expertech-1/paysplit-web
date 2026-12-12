"use server";

import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { updateNotifications } from "@/lib/api/auth";
import { readClientContext } from "@/lib/api/client-context";
import { ApiError } from "@/lib/api/http";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";
import { toFormError, validationError } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";

import { notificationsSchema, type NotificationsValues } from "./schemas";

const EMAIL_NOT_VERIFIED = "Verify your email first. Open the link we emailed you, then come back.";

export async function updateNotificationsAction(input: NotificationsValues): Promise<FormResult<never>> {
  const parsed = notificationsSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  const caller = { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
  try {
    await updateNotifications(parsed.data.activityEmails, caller);
    return { status: "success" };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toFormError(error, [], { EMAIL_NOT_VERIFIED });
  }
}
