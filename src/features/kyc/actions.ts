"use server";

import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { readClientContext } from "@/lib/api/client-context";
import { ApiError } from "@/lib/api/http";
import { getKycStatus, submitIdentity, submitLiveness, updateProfile, type KycStatus } from "@/lib/api/kyc";
import { requireAccessToken, SESSION_EXPIRED_PATH } from "@/lib/auth/session";
import { toFormError, validationError } from "@/lib/forms/api-form-error";
import type { FormResult } from "@/lib/forms/form-result";

import { KYC_ERROR_MESSAGES } from "./messages";
import { identitySchema, profileSchema, selfieSchema, type IdentityValues, type ProfileValues } from "./schemas";

/** A KYC step's result: the new status on success, or what to show on the form. */
export type KycStepResult<Field extends string> =
  | { status: "success"; kyc: KycStatus }
  | Extract<FormResult<Field>, { status: "error" }>;

export async function saveProfileAction(input: ProfileValues): Promise<KycStepResult<keyof ProfileValues>> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return asStepError(validationError(parsed.error.issues));
  return run(["country", "phoneNumber"], async (caller) => {
    await updateProfile(parsed.data, caller);
    return getKycStatus(caller);
  });
}

export async function verifyIdentityAction(input: IdentityValues): Promise<KycStepResult<keyof IdentityValues>> {
  const parsed = identitySchema.safeParse(input);
  if (!parsed.success) return asStepError(validationError(parsed.error.issues));
  return run(["idType", "idNumber"], (caller) => submitIdentity(parsed.data, caller));
}

export async function checkLivenessAction(selfie: string): Promise<KycStepResult<"selfie">> {
  const parsed = selfieSchema.safeParse(selfie);
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0]?.message };
  const result = await run(["selfie"], (caller) => submitLiveness(parsed.data, caller));
  // The selfie step has no field to highlight, so a selfie field error is the message.
  if (result.status === "error" && result.fieldErrors?.selfie) {
    return { status: "error", message: "The photo could not be used. Take it again." };
  }
  return result;
}

async function run<Field extends string>(
  fields: readonly Field[],
  call: (caller: { accessToken: string; client: ReturnType<typeof readClientContext> }) => Promise<KycStatus>,
): Promise<KycStepResult<Field>> {
  const caller = { accessToken: await requireAccessToken(), client: readClientContext(await headers()) };
  try {
    return { status: "success", kyc: await call(caller) };
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(SESSION_EXPIRED_PATH);
    return asStepError(toFormError(error, fields, KYC_ERROR_MESSAGES));
  }
}

function asStepError<Field extends string>(result: FormResult<Field>): KycStepResult<Field> {
  return result.status === "error" ? result : { status: "error" };
}
