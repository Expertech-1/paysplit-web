"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { DESTINATIONS_PATH } from "@/features/beneficiaries/paths";
import type { Bank, Beneficiary } from "@/lib/api/beneficiaries";

import { BeneficiaryFormDialog } from "./beneficiary-form-dialog";
import { DeleteBeneficiaryDialog } from "./delete-beneficiary-dialog";
import { toFormValues } from "./form-values";

/** Edit and remove, on the beneficiary's own page. Removing returns to the list. */
export function BeneficiaryActions({ beneficiary, banks }: { beneficiary: Beneficiary; banks: Bank[] | null }) {
  const router = useRouter();
  const [announcement, setAnnouncement] = useState("");

  return (
    <div className="flex flex-wrap gap-2">
      {banks && (
        <BeneficiaryFormDialog
          banks={banks}
          existing={{ id: beneficiary.id, accountName: beneficiary.accountName, values: toFormValues(beneficiary) }}
          trigger={
            <Button type="button" variant="outline" size="lg">
              <Pencil aria-hidden="true" />
              Edit
            </Button>
          }
          onSaved={() => setAnnouncement("Beneficiary updated.")}
        />
      )}
      <DeleteBeneficiaryDialog
        beneficiary={beneficiary}
        trigger={
          <Button type="button" variant="outline" size="lg" className="text-destructive hover:text-destructive">
            <Trash2 aria-hidden="true" />
            Remove
          </Button>
        }
        onDeleted={() => router.push(DESTINATIONS_PATH)}
      />
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
