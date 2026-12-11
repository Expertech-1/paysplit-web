/** "******4567": only the last four digits of a bank account number. */
export function maskAccountNumber(accountNumber: string): string {
  return `${"*".repeat(Math.max(accountNumber.length - 4, 0))}${accountNumber.slice(-4)}`;
}
