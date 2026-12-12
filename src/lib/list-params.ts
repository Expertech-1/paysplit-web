/**
 * List filters read from the URL. Anything malformed is dropped rather than sent, so a hand-edited
 * link shows the unfiltered list instead of an error.
 */
type Param = string | string[] | undefined;

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const LAGOS_OFFSET = "+01:00"; // Lagos has no daylight saving.

export function textParam(value: Param, max = 100): string | undefined {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  return text && text.length <= max ? text : undefined;
}

export function oneOf<T extends string>(value: Param, options: readonly T[]): T | undefined {
  return typeof value === "string" && (options as readonly string[]).includes(value) ? (value as T) : undefined;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A record id from the URL; the API decides whether it is the user's. */
export function idParam(value: Param): string | undefined {
  return typeof value === "string" && UUID.test(value) ? value : undefined;
}

/** "2026-12-01" from a date input, if it is a real calendar day. */
export function dayParam(value: Param): string | undefined {
  if (typeof value !== "string") return undefined;
  const match = DAY.exec(value);
  if (!match) return undefined;
  const [, year, month, day] = match.map(Number) as [number, number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? value : undefined;
}

/** The start of a Lagos day, as the API's "at or after" bound. */
export function startOfLagosDay(day: string): string {
  return `${day}T00:00:00${LAGOS_OFFSET}`;
}

/** The start of the next Lagos day, as the API's "before" bound, so the whole day is included. */
export function endOfLagosDay(day: string): string {
  const next = new Date(`${day}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  return startOfLagosDay(next.toISOString().slice(0, 10));
}

/** The API's from/to bounds for a date range picked in Lagos days. */
export function lagosDayRange(from: string | undefined, to: string | undefined) {
  return { from: from && startOfLagosDay(from), to: to && endOfLagosDay(to) };
}

/**
 * Page number from the URL (1 when missing or not a number) and the API offset for it. Pages stop
 * where the API's offset limit does, so a hand-edited page number shows an empty page, not an error.
 */
export const PAGE_SIZE = 20;
const MAX_OFFSET = 100_000;
const MAX_PAGE = MAX_OFFSET / PAGE_SIZE + 1;
export function pageFrom(value: string | string[] | undefined): { page: number; offset: number } {
  const page = typeof value === "string" && /^\d{1,6}$/.test(value) ? Math.min(Math.max(Number(value), 1), MAX_PAGE) : 1;
  return { page, offset: (page - 1) * PAGE_SIZE };
}
