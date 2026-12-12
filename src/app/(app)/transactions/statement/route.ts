import type { NextRequest } from "next/server";

import { backWithError, serveDownload } from "@/features/transactions/downloads";
import { TRANSACTIONS_PATH } from "@/features/transactions/paths";
import { statementSchema } from "@/features/transactions/statement";
import { downloadStatement } from "@/lib/api/transactions";

/** GET /transactions/statement?from&to&format: the account statement as a PDF or CSV download. */
export async function GET(request: NextRequest) {
  const returnTo = transactionsPageOf(request);
  const parsed = statementSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
  if (!parsed.success) return backWithError(request, returnTo, "invalid");
  return serveDownload(request, returnTo, (caller) => downloadStatement(parsed.data, caller), "invalid");
}

/** The transactions page the request came from, filters included, so a failed download keeps them. */
function transactionsPageOf(request: NextRequest): string {
  const referer = URL.parse(request.headers.get("referer") ?? "");
  if (referer?.origin !== request.nextUrl.origin || referer.pathname !== TRANSACTIONS_PATH) return TRANSACTIONS_PATH;
  referer.searchParams.delete("downloadError");
  return `${referer.pathname}${referer.search}`;
}
