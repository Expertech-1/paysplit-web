"use client";

import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { beneficiaryPath } from "@/features/beneficiaries/paths";
import { CATEGORY_LABELS } from "@/features/beneficiaries/schemas";
import type { Bank, Beneficiary } from "@/lib/api/beneficiaries";
import { maskAccountNumber } from "@/lib/format/account-number";

import { BeneficiaryFormDialog } from "./beneficiary-form-dialog";
import { DeleteBeneficiaryDialog } from "./delete-beneficiary-dialog";
import { toFormValues } from "./form-values";

type BeneficiariesPanelProps = {
  beneficiaries: Beneficiary[];
  /** Null when the bank list could not be loaded: adding and editing wait for it. */
  banks: Bank[] | null;
};

/** FR-12: the user's beneficiaries, with add, view, edit and remove. */
export function BeneficiariesPanel({ beneficiaries, banks }: BeneficiariesPanelProps) {
  const [announcement, setAnnouncement] = useState("");

  const addButton = (
    <Button type="button" size="lg" disabled={!banks}>
      <Plus aria-hidden="true" />
      Add beneficiary
    </Button>
  );

  return (
    <section aria-labelledby="beneficiaries-heading" className="grid gap-4 rounded-2xl border bg-card p-4 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="beneficiaries-heading" className="text-lg font-semibold">
          Beneficiaries
        </h2>
        {banks ? (
          <BeneficiaryFormDialog
            banks={banks}
            trigger={addButton}
            onSaved={() => setAnnouncement("Beneficiary saved.")}
          />
        ) : (
          addButton
        )}
      </div>
      {!banks && (
        <p className="text-sm text-muted-foreground">
          We can&apos;t load the list of banks just now, so adding and editing are paused. Refresh the page to try
          again.
        </p>
      )}
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {beneficiaries.length === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">No beneficiaries yet</p>
          <p className="max-w-md text-muted-foreground">
            Add the people and bills you pay every month, like family, rent or school fees. You can then send part of
            each salary to them with a split rule.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full min-w-[720px] text-left text-sm">
            <caption className="sr-only">Your beneficiaries</caption>
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">
                  Recipient
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Bank
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Account number
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Category
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {beneficiaries.map((beneficiary) => (
                <tr key={beneficiary.id}>
                  <th scope="row" className="px-4 py-3 font-medium">
                    {beneficiary.name}
                    <span className="block font-normal text-muted-foreground">{beneficiary.accountName}</span>
                  </th>
                  <td className="px-4 py-3">{beneficiary.bankName}</td>
                  <td className="px-4 py-3 font-mono tabular-nums">{maskAccountNumber(beneficiary.accountNumber)}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-md border px-2 py-1">{CATEGORY_LABELS[beneficiary.category]}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button asChild variant="ghost" size="icon-lg">
                        <Link href={beneficiaryPath(beneficiary.id)} aria-label={`View ${beneficiary.name}`}>
                          <Eye aria-hidden="true" />
                        </Link>
                      </Button>
                      {banks && (
                        <BeneficiaryFormDialog
                          banks={banks}
                          existing={{
                            id: beneficiary.id,
                            accountName: beneficiary.accountName,
                            values: toFormValues(beneficiary),
                          }}
                          trigger={
                            <Button type="button" variant="ghost" size="icon-lg" aria-label={`Edit ${beneficiary.name}`}>
                              <Pencil aria-hidden="true" />
                            </Button>
                          }
                          onSaved={() => setAnnouncement("Beneficiary updated.")}
                        />
                      )}
                      <DeleteBeneficiaryDialog
                        beneficiary={beneficiary}
                        trigger={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-lg"
                            className="text-destructive hover:text-destructive"
                            aria-label={`Remove ${beneficiary.name}`}
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        }
                        onDeleted={() => setAnnouncement("Beneficiary removed.")}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
