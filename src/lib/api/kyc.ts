import "server-only";

import { z } from "zod";

import { userSchema, type User } from "@/lib/api/auth";
import { apiRequest, type ClientContext } from "@/lib/api/http";
import { parseOrThrow } from "@/lib/api/parse";
import type { components } from "@/lib/api/schema";

type Schemas = components["schemas"];

export type KycStatus = Schemas["KycStatus"];
export type IdentityNumberType = Schemas["IdentityNumberType"];
export type ProfileUpdate = Schemas["UpdateProfileRequest"];
export type IdentitySubmission = Schemas["SubmitIdentityRequest"];

const identityNumberType = z.enum(["bvn", "nin"]);

export const kycStatusSchema = z.object({
  status: z.enum(["not_started", "in_progress", "action_required", "approved"]),
  nextStep: z.enum(["profile", "identity", "liveness"]).nullable(),
  country: z.enum(["NG"]).nullable(),
  identityNumberTypes: z.array(identityNumberType),
  identity: z
    .object({ type: identityNumberType, maskedNumber: z.string(), verifiedAt: z.string() })
    .nullable(),
  livenessVerifiedAt: z.string().nullable(),
  failure: z.enum(["identity_not_verified", "liveness_failed"]).nullable(),
  approvedAt: z.string().nullable(),
}) satisfies z.ZodType<KycStatus>;

type Caller = { accessToken: string; client?: ClientContext };

// The API waits up to 20 s on the verification provider.
const CHECK_TIMEOUT_MS = 30_000;

export async function getKycStatus({ accessToken }: Caller): Promise<KycStatus> {
  const body = await apiRequest({ method: "GET", path: "/v1/kyc", accessToken });
  return parseOrThrow(kycStatusSchema, body, "KYC status");
}

export async function updateProfile(profile: ProfileUpdate, caller: Caller): Promise<User> {
  const body = await apiRequest({ method: "PUT", path: "/v1/me/profile", body: profile, ...caller });
  return parseOrThrow(userSchema, body, "profile");
}

export async function submitIdentity(identity: IdentitySubmission, caller: Caller): Promise<KycStatus> {
  const body = await apiRequest({ method: "POST", path: "/v1/kyc/identity", body: identity, timeoutMs: CHECK_TIMEOUT_MS, ...caller });
  return parseOrThrow(kycStatusSchema, body, "identity check");
}

/** `selfie` is a JPEG data URL. */
export async function submitLiveness(selfie: string, caller: Caller): Promise<KycStatus> {
  const body = await apiRequest({ method: "POST", path: "/v1/kyc/liveness", body: { selfie }, timeoutMs: CHECK_TIMEOUT_MS, ...caller });
  return parseOrThrow(kycStatusSchema, body, "liveness check");
}
