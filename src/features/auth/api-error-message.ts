import "server-only";

import { ApiError } from "@/lib/api/http";

import type { FormResult } from "./form-result";

const UNAVAILABLE = "We couldn't reach PaySplit just now. Check your connection and try again in a moment.";

const UNEXPECTED = "Something went wrong on our side. Try again, and contact support if it keeps happening.";

const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: "Email or password is incorrect.",
  RATE_LIMITED: "Too many attempts. Wait a few minutes, then try again.",
  VALIDATION_ERROR: "Some details need fixing. Check the highlighted fields.",
};

/** Turns any error from an auth API call into a message the form can show. */
export function toFormError<Field extends string>(error: unknown, fields: readonly Field[]): FormResult<Field> {
  if (!(error instanceof ApiError) || error.status >= 500) {
    console.error("Auth request failed", { error: error instanceof Error ? error.name : "unknown" });
    return { status: "error", message: UNAVAILABLE };
  }
  return {
    status: "error",
    message: MESSAGES[error.code] ?? UNEXPECTED,
    fieldErrors: pickKnownFields(error.fields, fields),
  };
}

function pickKnownFields<Field extends string>(
  apiFields: Record<string, string> | undefined,
  fields: readonly Field[],
): Partial<Record<Field, string>> | undefined {
  if (!apiFields) return undefined;
  const known = fields.filter((field) => field in apiFields);
  if (known.length === 0) return undefined;
  return Object.fromEntries(known.map((field) => [field, apiFields[field]])) as Partial<Record<Field, string>>;
}
