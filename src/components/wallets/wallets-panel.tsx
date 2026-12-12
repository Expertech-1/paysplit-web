"use client";

import { ArrowDownToLine, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "@/components/dialogs/confirm-dialog";
import { Button } from "@/components/ui/button";
import { deleteWalletAction } from "@/features/wallets/actions";
import { WALLET_CATEGORY_LABELS } from "@/features/wallets/schemas";
import type { Wallet, WalletList } from "@/lib/api/wallets";
import { formatDate } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { koboToNairaInput } from "@/lib/format/money-input";

import { MoveToSalaryDialog } from "./move-to-salary-dialog";
import { WalletFormDialog } from "./wallet-form-dialog";

/** FR-09/10/11: the user's wallets with balances and targets; create, edit, move out, remove. */
export function WalletsPanel({ list }: { list: WalletList }) {
  const [announcement, setAnnouncement] = useState("");
  const announce = (message: string) => () => setAnnouncement(message);

  return (
    <section aria-labelledby="wallets-heading" className="grid gap-4 rounded-2xl border bg-card p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="wallets-heading" className="text-lg font-semibold">
            Wallets
          </h2>
          {list.totalBalance && (
            <p className="text-sm text-muted-foreground">Total in wallets: {formatMoney(list.totalBalance)}</p>
          )}
        </div>
        <WalletFormDialog
          trigger={
            <Button type="button" size="lg">
              <Plus aria-hidden="true" />
              Create wallet
            </Button>
          }
          onSaved={announce("Wallet created.")}
        />
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {list.wallets.length === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">No wallets yet</p>
          <p className="max-w-md text-muted-foreground">
            Create a wallet for each goal, like savings, rent or school fees. A split rule can then fill it from every
            salary.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.wallets.map((wallet) => (
            <li key={wallet.id}>
              <WalletCard wallet={wallet} announce={announce} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function WalletCard({ wallet, announce }: { wallet: Wallet; announce: (message: string) => () => void }) {
  const hasMoney = wallet.balance.amountMinor !== "0";
  return (
    <article aria-labelledby={`wallet-${wallet.id}`} className="grid gap-3 rounded-xl border p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 id={`wallet-${wallet.id}`} className="font-medium">
            {wallet.name}
          </h3>
          <p className="text-sm text-muted-foreground">{WALLET_CATEGORY_LABELS[wallet.category]}</p>
        </div>
        <p className="text-lg font-semibold tabular-nums">
          <span className="sr-only">Balance: </span>
          {formatMoney(wallet.balance)}
        </p>
      </div>
      {wallet.target && wallet.targetProgressBps !== null ? (
        <TargetProgress target={wallet.target} progressBps={wallet.targetProgressBps} name={wallet.name} />
      ) : (
        <p className="text-sm text-muted-foreground">No target set</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <p className="text-sm text-muted-foreground">Created {formatDate(wallet.createdAt)}</p>
        <div className="flex gap-1">
          {hasMoney && (
            <MoveToSalaryDialog
              wallet={wallet}
              trigger={
                <Button type="button" variant="ghost" size="icon-lg" aria-label={`Move money out of ${wallet.name}`}>
                  <ArrowDownToLine aria-hidden="true" />
                </Button>
              }
              onMoved={announce("Money moved to your salary account.")}
            />
          )}
          <WalletFormDialog
            existing={{
              id: wallet.id,
              values: {
                name: wallet.name,
                category: wallet.category,
                target: wallet.target ? koboToNairaInput(wallet.target.amountMinor) : "",
              },
            }}
            trigger={
              <Button type="button" variant="ghost" size="icon-lg" aria-label={`Edit ${wallet.name}`}>
                <Pencil aria-hidden="true" />
              </Button>
            }
            onSaved={announce("Wallet updated.")}
          />
          <ConfirmDialog
            title={`Remove ${wallet.name}?`}
            description={
              hasMoney
                ? "This wallet still holds money. Move it to your salary account first, then remove the wallet."
                : "Its split rule is removed too. Past allocations stay in your history."
            }
            confirmLabel="Remove"
            pendingLabel="Removing…"
            cancelLabel="Keep wallet"
            destructive
            confirmDisabled={hasMoney}
            onConfirm={() => deleteWalletAction(wallet.id)}
            onDone={announce("Wallet removed.")}
            trigger={
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                className="text-destructive hover:text-destructive"
                aria-label={`Remove ${wallet.name}`}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            }
          />
        </div>
      </div>
    </article>
  );
}

function TargetProgress({
  target,
  progressBps,
  name,
}: {
  target: Wallet["balance"];
  progressBps: number;
  name: string;
}) {
  const percent = Math.floor(progressBps / 100);
  // The bar stops at 100%; the text still says how far past the target the wallet is.
  const filled = Math.min(percent, 100);
  return (
    <div className="grid gap-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Target {formatMoney(target)}</span>
        <span className="font-medium">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={`${name} progress towards target`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={filled}
        aria-valuetext={`${String(percent)}%`}
        className="h-2 overflow-hidden rounded-full bg-secondary"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${String(filled)}%` }} />
      </div>
    </div>
  );
}
