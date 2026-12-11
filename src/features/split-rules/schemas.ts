import { z } from "zod";

import { nairaToKobo, percentToBasisPoints } from "@/lib/format/money-input";

export const PRIORITIES = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"] as const;

/** The rule form. Destination is "wallet:<id>" or "beneficiary:<id>"; value is naira or a percentage as typed. */
export const splitRuleSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a rule name.").max(60, "Use at most 60 characters."),
    destination: z.string().regex(/^(wallet|beneficiary):.+$/, "Choose a wallet or beneficiary."),
    method: z.enum(["fixed", "percentage"], "Choose how much to send."),
    value: z.string().trim(),
    priority: z.enum(PRIORITIES, "Choose a priority from 1 to 10."),
  })
  .superRefine((rule, context) => {
    if (rule.method === "fixed") {
      const kobo = nairaToKobo(rule.value);
      if (kobo === null || kobo === "0") {
        context.addIssue({ code: "custom", path: ["value"], message: "Enter an amount in naira, e.g. 50000." });
      }
      return;
    }
    const basisPoints = percentToBasisPoints(rule.value);
    if (basisPoints === null || basisPoints < 1 || basisPoints > 10_000) {
      context.addIssue({ code: "custom", path: ["value"], message: "Enter a percentage from 0.01 to 100." });
    }
  });

export type SplitRuleValues = z.infer<typeof splitRuleSchema>;
export type SplitRuleField = keyof SplitRuleValues;
export const SPLIT_RULE_FIELDS: readonly SplitRuleField[] = ["name", "destination", "method", "value", "priority"];

/** The API's allocation for a validated form. */
export function toAllocation(values: Pick<SplitRuleValues, "method" | "value">) {
  return values.method === "fixed"
    ? { method: "fixed" as const, amountMinor: nairaToKobo(values.value) ?? "" }
    : { method: "percentage" as const, basisPoints: percentToBasisPoints(values.value) ?? 0 };
}

export function parseDestination(destination: string): { type: "wallet" | "beneficiary"; id: string } {
  const [type, ...rest] = destination.split(":");
  if (type !== "wallet" && type !== "beneficiary") throw new RangeError("Not a destination");
  return { type, id: rest.join(":") };
}
