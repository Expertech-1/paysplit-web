import Link from "next/link";

import { DataTable } from "@/components/lists/section";
import { StatusBadge } from "@/components/states/status-badge";
import { fullName, RECEIPT_ORIGIN, SPLIT_STATUS } from "@/features/admin/labels";
import { adminSalaryPaymentPath, adminUserPath } from "@/features/admin/paths";
import type { AdminSalaryReceipt } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

/** FR-31: confirmed salary payments, with test pay-ins marked as such. */
export function ReceiptsTable({ receipts, showUser = true }: { receipts: AdminSalaryReceipt[]; showUser?: boolean }) {
  return (
    <DataTable
      caption="Confirmed salary payments, newest first"
      head={["Paid", ...(showUser ? ["User"] : []), "Type", "Amount", "Provider reference", "Split"]}
    >
      {receipts.map((receipt) => {
        const origin = RECEIPT_ORIGIN[receipt.origin];
        const split = SPLIT_STATUS[receipt.splitStatus];
        return (
          <tr key={receipt.id} className="align-top">
            <th scope="row" className="px-4 py-3 font-medium whitespace-nowrap">
              <Link href={adminSalaryPaymentPath(receipt.id)} className="text-primary underline">
                {formatDateTime(receipt.paidAt)}
              </Link>
            </th>
            {showUser && (
              <td className="px-4 py-3">
                <Link href={adminUserPath(receipt.user.id)} className="text-primary underline">
                  {fullName(receipt.user)}
                </Link>
              </td>
            )}
            <td className="px-4 py-3">
              <StatusBadge tone={origin.tone}>{origin.label}</StatusBadge>
            </td>
            <td className="px-4 py-3 tabular-nums">{formatMoney(receipt.amount)}</td>
            <td className="px-4 py-3 font-mono text-xs break-all">{receipt.providerReference}</td>
            <td className="px-4 py-3">
              <StatusBadge tone={split.tone}>{split.label}</StatusBadge>
            </td>
          </tr>
        );
      })}
    </DataTable>
  );
}
