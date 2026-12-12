import { z } from "zod";

// The API is the authority on these rules; checking here only saves a round trip.
export const STATEMENT_MAX_DAYS = 366;
const DAY_MS = 24 * 60 * 60 * 1000;

const day = z.iso.date("Choose a date.");

/** The statement download form, shared by the dialog and the route handler that serves the file. */
export const statementSchema = z
  .object({
    from: day,
    to: day,
    format: z.enum(["pdf", "csv"], "Choose PDF or CSV."),
  })
  .refine(({ from, to }) => from <= to, {
    error: "Choose an end date on or after the start date.",
    path: ["to"],
  })
  .refine(({ from, to }) => (Date.parse(to) - Date.parse(from)) / DAY_MS < STATEMENT_MAX_DAYS, {
    error: `Choose a period of at most ${STATEMENT_MAX_DAYS} days.`,
    path: ["to"],
  });

export type StatementValues = z.infer<typeof statementSchema>;

/** Why a statement or receipt download came back to the page instead of a file. */
export const DOWNLOAD_ERRORS = {
  invalid: "That period cannot be downloaded. Choose dates up to a year apart, with the end on or after the start.",
  too_many: "Too many downloads in a short time. Wait a few minutes, then try again.",
  unavailable: "We could not create the file just now. Try again in a minute.",
  not_ready: "A receipt is available once the transaction is successful.",
} as const;

export type DownloadError = keyof typeof DOWNLOAD_ERRORS;

const lagosDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Lagos",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** This month so far, in Lagos days: the statement most people want. */
export function defaultStatementPeriod(now: Date): {
  from: string;
  to: string;
} {
  const today = lagosDay.format(now);
  return { from: `${today.slice(0, 8)}01`, to: today };
}
