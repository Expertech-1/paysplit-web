import { StatusBadge } from "@/components/states/status-badge";
import { DESTINATION_TYPE_LABELS } from "@/features/split-rules/labels";
import { ALLOCATION_STATUS, SKIP_REASON, TRANSFER_STATUS } from "@/features/splits/labels";
import type { SplitAllocationResult, SplitExecution } from "@/lib/api/splits";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

/** FR-20: what each rule did in one split run, and the totals. */
export function SplitBreakdown({ execution }: { execution: SplitExecution }) {
  const totals: [string, string][] = [
    ["To wallets", formatMoney(execution.totals.toWallets)],
    ["To beneficiaries", formatMoney(execution.totals.toBeneficiaries)],
    ["On the way to banks", formatMoney(execution.totals.pending)],
    ["Stayed in salary account", formatMoney(execution.totals.remaining)],
  ];

  return (
    <div className="grid gap-6">
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {totals.map(([term, value]) => (
          <div key={term} className="grid gap-1 rounded-2xl border bg-card p-4">
            <dt className="text-sm text-muted-foreground">{term}</dt>
            <dd className="text-xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <section aria-labelledby="allocations-heading" className="grid gap-4 rounded-2xl border bg-card p-4 md:p-6">
        <h2 id="allocations-heading" className="text-lg font-semibold">
          Rules in this split
        </h2>
        {execution.allocations.length === 0 ? (
          <p className="text-muted-foreground">No rules were active for this split, so the salary stayed in your account.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[760px] text-left text-sm">
              <caption className="sr-only">Each rule in the order it ran</caption>
              <thead className="bg-muted text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Priority
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Rule
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Destination
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Requested
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Sent
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {execution.allocations.map((allocation) => (
                  <AllocationRow key={allocation.id} allocation={allocation} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function AllocationRow({ allocation }: { allocation: SplitAllocationResult }) {
  const status = ALLOCATION_STATUS[allocation.status];
  const transfer = allocation.transfer;

  return (
    <tr className="align-top">
      <td className="px-4 py-3 tabular-nums">{allocation.priority}</td>
      <th scope="row" className="px-4 py-3 font-medium">
        {allocation.ruleName}
      </th>
      <td className="px-4 py-3">
        {allocation.destination.name}
        <span className="block text-muted-foreground">
          {DESTINATION_TYPE_LABELS[allocation.destination.type]}
          {transfer && `, ${transfer.bankName} ending ${transfer.accountNumberLast4}`}
        </span>
      </td>
      <td className="px-4 py-3 text-right tabular-nums">{formatMoney(allocation.requested)}</td>
      <td className="px-4 py-3 text-right tabular-nums">{formatMoney(allocation.allocated)}</td>
      <td className="px-4 py-3">
        <StatusBadge tone={(transfer ? TRANSFER_STATUS[transfer.status] : status).tone}>
          {(transfer ? TRANSFER_STATUS[transfer.status] : status).label}
        </StatusBadge>
        {allocation.skipReason && <span className="mt-1 block text-muted-foreground">{SKIP_REASON[allocation.skipReason]}</span>}
        {transfer?.failureReason && <span className="mt-1 block text-muted-foreground">{transfer.failureReason}</span>}
        {transfer?.fee && transfer.status === "successful" && (
          <span className="mt-1 block text-muted-foreground">Bank fee paid by PaySplit: {formatMoney(transfer.fee)}</span>
        )}
        {transfer?.completedAt && (
          <span className="mt-1 block text-muted-foreground">{formatDateTime(transfer.completedAt)}</span>
        )}
        <span className="mt-1 block text-xs text-muted-foreground">Reference {transfer?.reference ?? allocation.id}</span>
      </td>
    </tr>
  );
}
