import type { NextRequest } from "next/server";

import { backWithError, serveDownload } from "@/features/transactions/downloads";
import { TRANSACTIONS_PATH } from "@/features/transactions/paths";
import { statementSchema } from "@/features/transactions/statement";
import { downloadStatement } from "@/lib/api/transactions";

/** GET /transactions/statement?from&to&format: the account statement as a PDF or CSV download. */
export async function GET(request: NextRequest) {
  const parsed = statementSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return backWithError(request, TRANSACTIONS_PATH, "invalid");
  return serveDownload(request, TRANSACTIONS_PATH, (caller) => downloadStatement(parsed.data, caller));
}
