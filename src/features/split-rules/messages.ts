/** API error codes the split rule screens explain, with the next action the user can take. */
export const SPLIT_RULE_ERROR_MESSAGES: Record<string, string> = {
  SPLIT_RULE_EXISTS: "This destination already has a split rule. Edit that rule instead.",
  KYC_REQUIRED: "Verify your identity before activating a rule. Go to Verify identity to continue.",
  PROFILE_INCOMPLETE: "Set your country in your profile first. Go to Verify identity to add it.",
  EMAIL_NOT_VERIFIED: "Verify your email first. Open the link we emailed you, then come back.",
  CONFLICT: "This rule changed since the page loaded. Refresh the page, then try again.",
  NOT_FOUND: "This rule or its destination no longer exists. Refresh the page.",
};
