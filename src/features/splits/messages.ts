/** API error codes Run Now explains, with the next action the user can take. */
export const SPLIT_RUN_ERROR_MESSAGES: Record<string, string> = {
  KYC_REQUIRED: "Verify your identity before running a split. Go to Verify identity to continue.",
  SALARY_ACCOUNT_REQUIRED: "Get your salary account on the dashboard first. Splits run on salary paid into it.",
  NO_ACTIVE_RULES: "You have no active split rules. Activate a rule on the Split rules page, then run the split.",
  NOTHING_TO_SPLIT: "There is no unallocated salary to split right now. Run Now works once new salary has arrived.",
  RATE_LIMITED: "You've run several splits in a short while. Wait 15 minutes, then try again.",
};
