"use server";

import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { readClientContext } from "@/lib/api/client-context";
import { ApiError } from "@/lib/api/http";
import { requestSalaryAccount } from "@/lib/api/salary-account";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";
import { toFormError } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";

const MESSAGES: Record<string, string> = {
  KYC_REQUIRED: "Verify your identity first. Your salary account opens as soon as you're approved.",
  PAYMENTS_UNAVAILABLE: "Salary accounts are unavailable for a moment. Try again in a few minutes.",
};

/** Asks for the salary account again (after a failure, or for accounts verified before it existed). */
export async function requestSalaryAccountAction(): Promise<FormResult<never>> {
  const caller = { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
  try {
    await requestSalaryAccount(caller);
    return { status: "success" };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toFormError(error, [], MESSAGES);
  }
}
