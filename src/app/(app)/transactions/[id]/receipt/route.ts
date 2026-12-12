import type { NextRequest } from "next/server";

import { serveDownload } from "@/features/transactions/downloads";
import { transactionPath } from "@/features/transactions/paths";
import { downloadReceipt } from "@/lib/api/transactions";

/** GET /transactions/{id}/receipt: the transaction's PDF receipt as a download. */
export async function GET(request: NextRequest, { params }: RouteContext<"/transactions/[id]/receipt">) {
  const { id } = await params;
  return serveDownload(request, transactionPath(id), (caller) => downloadReceipt(id, caller));
}
