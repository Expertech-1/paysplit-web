import { z } from "zod";

// The API is the authority on these rules; checking here only saves a round trip.
const NIGERIAN_MOBILE = /^(?:\+?2340?|0)[789][01]\d{8}$/;

export const COUNTRY_OPTIONS = [{ code: "NG", name: "Nigeria", dialCode: "+234" }] as const;

export const profileSchema = z.object({
  country: z.enum(["NG"], "Choose your country."),
  phoneNumber: z
    .string()
    .trim()
    .min(1, "Enter your mobile number.")
    .refine((value) => NIGERIAN_MOBILE.test(value.replace(/[\s()-]/g, "")), "Enter a Nigerian mobile number, like 0803 123 4567."),
});

export type ProfileValues = z.infer<typeof profileSchema>;

export const IDENTITY_LABELS = {
  bvn: { short: "BVN", long: "Bank Verification Number (BVN)", hint: "Dial *565*0# on the phone number linked to your bank to see your BVN." },
  nin: { short: "NIN", long: "National Identification Number (NIN)", hint: "Dial *346# on the phone number you registered with NIMC to see your NIN." },
} as const;

export const identitySchema = z.object({
  idType: z.enum(["bvn", "nin"], "Choose BVN or NIN."),
  idNumber: z
    .string()
    .trim()
    .regex(/^\d{11}$/, "Enter all 11 digits, numbers only."),
});

export type IdentityValues = z.infer<typeof identitySchema>;

const JPEG_DATA_URL_PREFIX = "data:image/jpeg;base64,";
// The API's cap: 512 KiB of JPEG, base64-encoded, plus the prefix.
const MAX_SELFIE_LENGTH = JPEG_DATA_URL_PREFIX.length + Math.ceil((512 * 1024) / 3) * 4;

/** A selfie for the liveness check: a JPEG data URL the API accepts. */
export const selfieSchema = z
  .string()
  .startsWith(JPEG_DATA_URL_PREFIX, "The photo could not be read. Take it again.")
  .max(MAX_SELFIE_LENGTH, "The photo is too large. Take it again.");
