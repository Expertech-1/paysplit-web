"use server";

import "server-only";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createPayIn, updateAdminProfile, type AdminPayIn } from "@/lib/api/admin";
import { ApiError } from "@/lib/api/http";
import { SESSION_EXPIRED_PATH } from "@/lib/auth/session";
import { nairaToKobo } from "@/lib/format/money-input";
import { toFormError, validationError, withFormFieldNames } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";

import { ADMIN_PATH, adminPayInPath } from "./paths";
import { adminProfileSchema, payInSchema, type AdminProfileField, type AdminProfileValues, type PayInValues } from "./schemas";
import { adminCaller } from "./server";

const PAY_IN_MESSAGES: Record<string, string> = {
  PAY_IN_NOT_ALLOWED: "This user can't get a pay-in yet: they need approved identity verification and an active salary account.",
  TEST_PAY_INS_UNAVAILABLE: "Test pay-ins only run while the payment provider is in test mode.",
  PAYMENTS_UNAVAILABLE: "Payments are not set up on the server, so test pay-ins can't run right now.",
  CONFLICT: "This review was already used for another pay-in. Change the amount, then review it again.",
  NOT_FOUND: "This user no longer exists.",
  FORBIDDEN: "Only admins can start pay-ins.",
};

/**
 * FR-32: starts a test pay-in. The key is made when the review opens, so a double click or a
 * retry returns the same pay-in. Opens the pay-in on success.
 */
export async function createPayInAction(input: PayInValues): Promise<FormResult<"amount">> {
  const parsed = payInSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  const { userId, amount, idempotencyKey } = parsed.data;
  const caller = await adminCaller();
  let payIn: AdminPayIn;
  try {
    payIn = await createPayIn({ userId, amountMinor: nairaToKobo(amount) ?? "", idempotencyKey }, caller);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toFormError(withFormFieldNames(error, { amountMinor: "amount" }), ["amount"], PAY_IN_MESSAGES);
  }
  revalidatePath(ADMIN_PATH, "layout");
  redirect(adminPayInPath(payIn.id));
}

export async function updateAdminProfileAction(input: AdminProfileValues): Promise<FormResult<AdminProfileField>> {
  const parsed = adminProfileSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error.issues);
  const caller = await adminCaller();
  try {
    await updateAdminProfile(parsed.data, caller);
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return toFormError(error, ["firstName", "lastName", "phoneNumber"]);
  }
  revalidatePath(ADMIN_PATH, "layout");
  return { status: "success" };
}
