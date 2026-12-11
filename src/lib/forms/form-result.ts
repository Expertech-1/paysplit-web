/** What a form's Server Action returns to its form. Success with a redirect never returns. */
export type FormResult<Field extends string> =
  | { status: "success" }
  | { status: "error"; message?: string; fieldErrors?: Partial<Record<Field, string>> };
