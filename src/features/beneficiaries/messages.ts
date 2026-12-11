/** API error codes the beneficiary forms explain, with the next action the user can take. */
export const BENEFICIARY_ERROR_MESSAGES: Record<string, string> = {
  ACCOUNT_NOT_FOUND: "We couldn't find that account. Check the bank and the account number.",
  BENEFICIARY_EXISTS: "You've already saved this bank account as a beneficiary.",
  PAYMENTS_UNAVAILABLE: "We can't check bank details right now. Nothing was saved; try again in a few minutes.",
  RATE_LIMITED: "You've checked several accounts in a short while. Wait 15 minutes, then try again.",
  EMAIL_NOT_VERIFIED: "Verify your email first. Open the link we emailed you, then come back.",
  NOT_FOUND: "This beneficiary no longer exists. Refresh the page.",
};
