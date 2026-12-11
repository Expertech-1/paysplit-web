import { z } from "zod";

import type { components } from "@/lib/api/schema";

/** Money on the wire: integer minor units (kobo) as a string. */
export const moneySchema = z.object({
  amountMinor: z.string().regex(/^-?\d+$/),
  currency: z.string().length(3),
}) satisfies z.ZodType<components["schemas"]["Money"]>;
