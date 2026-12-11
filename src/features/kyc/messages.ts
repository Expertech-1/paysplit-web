import type { KycStatus } from "@/lib/api/kyc";

/** API error codes a KYC form explains, with the next action the user can take. */
export const KYC_ERROR_MESSAGES: Record<string, string> = {
  EMAIL_NOT_VERIFIED: "Verify your email first. Open the link we emailed you, then come back.",
  PROFILE_INCOMPLETE: "Add your country and phone number first.",
  COUNTRY_LOCKED: "Your country can't change once identity verification has started. Contact support if it is wrong.",
  KYC_STEP_NOT_ALLOWED: "This step is already done or not open yet. Refresh the page to see where you are.",
  VERIFICATION_UNAVAILABLE:
    "Identity verification is down for a moment. Nothing was saved; try again in a few minutes.",
  RATE_LIMITED: "You've tried several times in a short while. Wait 15 minutes, then try again.",
  CONFLICT: "Your profile changed while we were checking. Try again.",
};

/** Why the last check failed, phrased as what to do next. */
export const KYC_FAILURE_MESSAGES: Record<NonNullable<KycStatus["failure"]>, string> = {
  identity_not_verified:
    "We couldn't verify that number. Check each digit and try again, or use your other ID.",
  liveness_failed:
    "We couldn't confirm a live selfie. Face the camera in good light, remove anything covering your face, and try again.",
};
