import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

/** Shows the server's per-field validation messages on the matching inputs. */
export function applyFieldErrors<Values extends FieldValues>(
  setError: UseFormSetError<Values>,
  fieldErrors: Partial<Record<Path<Values>, string>> | undefined,
): void {
  if (!fieldErrors) return;
  for (const [field, message] of Object.entries(fieldErrors) as [Path<Values>, string | undefined][]) {
    if (message) setError(field, { type: "server", message });
  }
}
