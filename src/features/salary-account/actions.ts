"use server";

import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { identitySchema, type IdentityValues } from "@/features/kyc/schemas";
import { readClientContext } from "@/lib/api/client-context";
import { ApiError } from "@/lib/api/http";
import { requestSalaryAccount } from "@/lib/api/salary-account";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";
import { toFormError, validationError } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";

const MESSAGES: Record<string, string> = {
  KYC_REQUIRED: "Verify your identity first, then open your salary account.",
  PAYMENTS_UNAVAILABLE: "Salary accounts are unavailable for a moment. Try again in a few minutes.",
};

/** Opens the salary account (or tries again after a failure) with the verified BVN or NIN. */
export async function requestSalaryAccountAction(input: IdentityValues): Promise<FormResult<keyof IdentityValues>> {
  const parsed = identitySchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  const caller = { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
  try {
    await requestSalaryAccount(parsed.data, caller);
    return { status: "success" };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toFormError(error, ["idType", "idNumber"], MESSAGES);
  }
}
