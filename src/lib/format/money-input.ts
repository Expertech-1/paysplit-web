/**
 * Amounts and percentages typed by people, turned into what the API takes without ever going
 * through a float: text in, integer text (kobo) or integer basis points out.
 */

const NAIRA_PATTERN = /^(\d{1,12})(?:\.(\d{1,2}))?$/;
const PERCENT_PATTERN = /^(\d{1,3})(?:\.(\d{1,2}))?$/;

/** "5,000.5" → "500050". Null unless it is a plain amount with at most two decimals. */
export function nairaToKobo(input: string): string | null {
  const match = NAIRA_PATTERN.exec(input.trim().replaceAll(",", ""));
  if (!match) return null;
  const [, naira = "0", kobo = ""] = match;
  const digits = `${naira}${kobo.padEnd(2, "0")}`.replace(/^0+(?=\d)/, "");
  return digits;
}

/** "500050" → "5000.50", for a form field. */
export function koboToNairaInput(amountMinor: string): string {
  const padded = amountMinor.padStart(3, "0");
  return `${padded.slice(0, -2).replace(/^0+(?=\d)/, "")}.${padded.slice(-2)}`;
}

/** "12.5" → 1250 basis points. Null unless it is a number with at most two decimals. */
export function percentToBasisPoints(input: string): number | null {
  const match = PERCENT_PATTERN.exec(input.trim().replace(/%$/, "").trim());
  if (!match) return null;
  const [, whole = "0", fraction = ""] = match;
  return Number.parseInt(`${whole}${fraction.padEnd(2, "0")}`, 10);
}

/** 1250 → "12.5". */
export function basisPointsToPercent(basisPoints: number): string {
  const whole = Math.trunc(basisPoints / 100);
  const fraction = String(basisPoints % 100).padStart(2, "0").replace(/0+$/, "");
  return fraction ? `${String(whole)}.${fraction}` : String(whole);
}
