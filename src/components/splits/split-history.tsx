import Link from "next/link";

import { StatusBadge } from "@/components/states/status-badge";
import { EXECUTION_STATUS, payCycleLabel, TRIGGER_LABELS } from "@/features/splits/labels";
import { splitPath } from "@/features/splits/paths";
import type { SplitExecutionSummary } from "@/lib/api/splits";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

/** FR-20: every split run, newest first, linking to its breakdown. */
export function SplitHistory({ executions }: { executions: SplitExecutionSummary[] }) {
  return (
    <section aria-labelledby="history-heading" className="grid gap-4 rounded-2xl border bg-card p-4 md:p-6">
      <h2 id="history-heading" className="text-lg font-semibold">
        Split history
      </h2>
      {executions.length === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">No splits yet</p>
          <p className="max-w-md text-muted-foreground">
            Your salary is split automatically as soon as it arrives in your salary account. You can also run a split
            yourself with Run split now.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Split runs, newest first</caption>
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Date
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Pay cycle
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Started by
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Salary
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  To wallets
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  To beneficiaries
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {executions.map((execution) => {
                const status = EXECUTION_STATUS[execution.status];
                return (
                  <tr key={execution.id}>
                    <th scope="row" className="px-4 py-3 font-medium">
                      <Link href={splitPath(execution.id)} className="text-primary underline">
                        {formatDateTime(execution.createdAt)}
                      </Link>
                    </th>
                    <td className="px-4 py-3">{payCycleLabel(execution.payCycle)}</td>
                    <td className="px-4 py-3">{TRIGGER_LABELS[execution.trigger]}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatMoney(execution.salary)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{formatMoney(execution.totals.toWallets)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatMoney(execution.totals.toBeneficiaries)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
