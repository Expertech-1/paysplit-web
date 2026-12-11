/** Money as the API sends it: integer minor units (kobo) in a string. */
export type Money = { amountMinor: string; currency: string };

const formatters = new Map<string, Intl.NumberFormat>();

function formatterFor(currency: string): Intl.NumberFormat {
  let formatter = formatters.get(currency);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-NG", { style: "currency", currency });
    formatters.set(currency, formatter);
  }
  return formatter;
}

/**
 * "₦25,000.50" for { amountMinor: "2500050", currency: "NGN" }. Display only: the amount is split
 * into naira and kobo as text and handed to Intl as an exact decimal string, never a float.
 */
export function formatMoney({ amountMinor, currency }: Money): string {
  const match = /^(-?)(\d+)$/.exec(amountMinor);
  if (!match) throw new RangeError(`Not an amount in minor units: "${amountMinor}"`);
  const [, sign, digits = "0"] = match;
  const padded = digits.padStart(3, "0");
  const decimal = `${sign}${padded.slice(0, -2)}.${padded.slice(-2)}` as Intl.StringNumericLiteral;
  return formatterFor(currency).format(decimal);
}
