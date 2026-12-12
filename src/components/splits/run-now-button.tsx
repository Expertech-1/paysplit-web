"use client";

import { Play } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { Button } from "@/components/ui/button";
import { runSplitAction } from "@/features/splits/actions";
import { RUN_BLOCKED, SKIP_REASON } from "@/features/splits/labels";
import type { SplitPreview } from "@/lib/api/splits";
import { formatMoney, type Money } from "@/lib/format/money";

/** FR-19: Run Now with a review of exactly what will move, or why it can't run yet. */
export function RunNowButton({ preview }: { preview: SplitPreview }) {
  // One key per review, made when it opens: a double click or a retry returns the same run.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());
  const blocked = preview.blockedReason ? RUN_BLOCKED[preview.blockedReason] : null;
  const movesNothing = preview.allocated?.amountMinor === "0";

  if (blocked || movesNothing || !preview.available || !preview.allocated || !preview.remaining) {
    return (
      <div className="grid justify-items-start gap-2">
        <Button type="button" size="lg" disabled>
          <Play aria-hidden="true" />
          Run split now
        </Button>
        {blocked && (
          <p className="text-sm text-muted-foreground">
            {blocked.text}{" "}
            <Link href={blocked.href} className="text-primary underline">
              {blocked.action}
            </Link>
          </p>
        )}
        {!blocked && movesNothing && preview.available && (
          <p className="text-sm text-muted-foreground">
            None of your active rules fits in the {formatMoney(preview.available)} not yet allocated, so a split would
            move nothing.{" "}
            <Link href="/rules" className="text-primary underline">
              Review your split rules
            </Link>
          </p>
        )}
      </div>
    );
  }

  return (
    <ConfirmDialog
      title="Review and run split"
      description={`Your active rules split the ${formatMoney(preview.available)} not yet allocated in your salary account.`}
      confirmLabel="Run split"
      pendingLabel="Running…"
      cancelLabel="Cancel"
      onOpen={() => setIdempotencyKey(crypto.randomUUID())}
      onConfirm={() => runSplitAction(idempotencyKey)}
      trigger={
        <Button type="button" size="lg">
          <Play aria-hidden="true" />
          Run split now
        </Button>
      }
    >
      <PreviewTable preview={preview} allocated={preview.allocated} remaining={preview.remaining} />
    </ConfirmDialog>
  );
}

function PreviewTable({
  preview,
  allocated,
  remaining,
}: {
  preview: SplitPreview;
  allocated: Money;
  remaining: Money;
}) {
  return (
    <div className="max-h-80 overflow-y-auto rounded-xl border">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">What this split will do, in the order the rules run</caption>
        <thead className="bg-muted text-muted-foreground">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">
              Rule
            </th>
            <th scope="col" className="px-3 py-2 text-right font-medium">
              Amount
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {preview.allocations.map((allocation) => (
            <tr key={allocation.ruleId}>
              <th scope="row" className="px-3 py-2 font-normal">
                <span className="font-medium">{allocation.ruleName}</span>
                <span className="block text-muted-foreground">To {allocation.destination.name}</span>
                {allocation.skipReason && (
                  <span className="block text-muted-foreground">Skipped: {SKIP_REASON[allocation.skipReason]}</span>
                )}
              </th>
              <td className="px-3 py-2 text-right tabular-nums">
                {allocation.outcome === "skip" ? (
                  <s aria-label={`Skipped, ${formatMoney(allocation.requested)}`}>
                    {formatMoney(allocation.requested)}
                  </s>
                ) : (
                  formatMoney(allocation.requested)
                )}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t bg-muted/50">
          <tr>
            <th scope="row" className="px-3 py-2 font-medium">
              Total to split
            </th>
            <td className="px-3 py-2 text-right font-medium tabular-nums">{formatMoney(allocated)}</td>
          </tr>
          <tr>
            <th scope="row" className="px-3 py-2 font-normal text-muted-foreground">
              Stays in salary account
            </th>
            <td className="px-3 py-2 text-right tabular-nums">{formatMoney(remaining)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
