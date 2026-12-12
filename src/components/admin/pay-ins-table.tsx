import Link from "next/link";

import { DataTable } from "@/components/lists/section";
import { StatusBadge } from "@/components/states/status-badge";
import { fullName, PAY_IN_STATUS } from "@/features/admin/labels";
import { adminPayInPath } from "@/features/admin/paths";
import { EXECUTION_STATUS } from "@/features/splits/labels";
import type { AdminPayInSummary } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

/** FR-32: admin test pay-ins with their confirmed amount and split outcome. */
export function PayInsTable({ payIns }: { payIns: AdminPayInSummary[] }) {
  return (
    <DataTable
      caption="Test pay-ins, newest first"
      head={["Started", "User", "Submitted", "Confirmed", "Pay-in", "Split", "By"]}
    >
      {payIns.map((payIn) => {
        const status = PAY_IN_STATUS[payIn.status];
        const split = payIn.split ? EXECUTION_STATUS[payIn.split.status] : null;
        return (
          <tr key={payIn.id} className="align-top">
            <th scope="row" className="px-4 py-3 font-medium whitespace-nowrap">
              <Link href={adminPayInPath(payIn.id)} className="text-primary underline">
                {formatDateTime(payIn.createdAt)}
              </Link>
            </th>
            <td className="px-4 py-3">{fullName(payIn.user)}</td>
            <td className="px-4 py-3 tabular-nums">{formatMoney(payIn.submitted)}</td>
            <td className="px-4 py-3 tabular-nums">{payIn.confirmed ? formatMoney(payIn.confirmed) : "Not yet"}</td>
            <td className="px-4 py-3">
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            </td>
            <td className="px-4 py-3">
              {split ? <StatusBadge tone={split.tone}>{split.label}</StatusBadge> : <span className="text-muted-foreground">Not split</span>}
            </td>
            <td className="px-4 py-3">{fullName(payIn.admin)}</td>
          </tr>
        );
      })}
    </DataTable>
  );
}
