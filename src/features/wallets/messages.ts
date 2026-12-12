/** API error codes the wallet forms explain, with the next action the user can take. */
export const WALLET_ERROR_MESSAGES: Record<string, string> = {
  PROFILE_INCOMPLETE: "Set your country in your profile first. Go to Verify identity to add it.",
  EMAIL_NOT_VERIFIED: "Verify your email first. Open the link we emailed you, then come back.",
  WALLET_NOT_EMPTY: "This wallet still holds money. Move it to your salary account first, then remove the wallet.",
  KYC_REQUIRED: "Verify your identity before moving money. Go to Verify identity to continue.",
  SALARY_ACCOUNT_REQUIRED: "Get your salary account on the dashboard before moving money out of a wallet.",
  NOT_FOUND: "This wallet no longer exists. Refresh the page.",
  CONFLICT: "That move was already made with another amount. Close this window and start a new move.",
};
