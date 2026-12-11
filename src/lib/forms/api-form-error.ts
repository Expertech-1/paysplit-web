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

/**
 * Turns any error from an API call into a message the form can show. `messages` adds or
 * overrides the text for API error codes the form knows about.
 */
export function toFormError<Field extends string>(
  error: unknown,
  fields: readonly Field[],
  messages: Record<string, string> = {},
): FormResult<Field> {
  if (!(error instanceof ApiError) || (error.status >= 500 && !(error.code in messages))) {
    console.error("API request failed", { error: error instanceof Error ? error.name : "unknown" });
    return { status: "error", message: UNAVAILABLE };
  }
  return {
    status: "error",
    message: messages[error.code] ?? MESSAGES[error.code] ?? UNEXPECTED,
    fieldErrors: pickKnownFields(error.fields, fields),
  };
}

/** A failed client-side parse of a Server Action's input, as a form result. */
export function validationError<Field extends string>(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): FormResult<Field> {
  const fieldErrors: Partial<Record<Field, string>> = {};
  for (const issue of issues) {
    const field = issue.path[0] as Field;
    fieldErrors[field] ??= issue.message;
  }
  return { status: "error", fieldErrors };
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

/** The same error with the API's field names (e.g. "targetMinor") renamed to the form's. */
export function withFormFieldNames(error: unknown, names: Record<string, string>): unknown {
  if (!(error instanceof ApiError) || !error.fields) return error;
  const fields = Object.fromEntries(
    Object.entries(error.fields).map(([field, message]) => [names[field] ?? field, message]),
  );
  return new ApiError(error.status, error.code, error.message, fields);
}
