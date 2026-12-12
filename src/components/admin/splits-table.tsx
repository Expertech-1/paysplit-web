import { DataTable } from "@/components/lists/section";
import { StatusBadge } from "@/components/states/status-badge";
import { EXECUTION_STATUS, payCycleLabel, TRIGGER_LABELS } from "@/features/splits/labels";
import type { SplitExecutionSummary } from "@/lib/api/splits";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

/** A user's split runs, as an admin sees them. */
export function SplitsTable({ splits }: { splits: SplitExecutionSummary[] }) {
  return (
    <DataTable caption="Split runs, newest first" head={["Run", "Type", "Split", "To wallets", "To beneficiaries", "Stayed", "Status"]}>
      {splits.map((split) => {
        const status = EXECUTION_STATUS[split.status];
        return (
          <tr key={split.id} className="align-top">
            <th scope="row" className="px-4 py-3 font-medium whitespace-nowrap">
              {formatDateTime(split.createdAt)}
            </th>
            <td className="px-4 py-3">
              {TRIGGER_LABELS[split.trigger]}
              <span className="block text-muted-foreground">{payCycleLabel(split.payCycle)}</span>
            </td>
            <td className="px-4 py-3 tabular-nums">{formatMoney(split.salary)}</td>
            <td className="px-4 py-3 tabular-nums">{formatMoney(split.totals.toWallets)}</td>
            <td className="px-4 py-3 tabular-nums">{formatMoney(split.totals.toBeneficiaries)}</td>
            <td className="px-4 py-3 tabular-nums">{formatMoney(split.totals.remaining)}</td>
            <td className="px-4 py-3">
              <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
            </td>
          </tr>
        );
      })}
    </DataTable>
  );
}
