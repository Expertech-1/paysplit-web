"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck, LoaderCircle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { SelectField } from "@/components/form/select-field";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  createBeneficiaryAction,
  lookUpAccountAction,
  updateBeneficiaryAction,
  type SaveResult,
} from "@/features/beneficiaries/actions";
import { beneficiarySchema, CATEGORY_LABELS, type BeneficiaryValues } from "@/features/beneficiaries/schemas";

type Bank = { code: string; name: string };

/** An existing beneficiary to edit; without one the dialog adds a new beneficiary. */
type Existing = { id: string; accountName: string; values: BeneficiaryValues };

type BeneficiaryFormDialogProps = {
  banks: readonly Bank[];
  existing?: Existing;
  trigger: React.ReactNode;
  onSaved: (id: string) => void;
};

type Lookup =
  | { status: "idle" }
  | { status: "checking"; key: string }
  | { status: "found"; accountName: string; key: string }
  | { status: "failed" };

const EMPTY: BeneficiaryValues = { name: "", category: "family", bankCode: "", accountNumber: "", narration: "" };
const CATEGORY_OPTIONS = Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label }));
const lookupKey = (bankCode: string, accountNumber: string) => `${bankCode}:${accountNumber}`;
const LOOKUP_FAILED_MESSAGE = "We couldn't check this account. Check your connection, then change a digit back to try again.";

/**
 * FR-12: add or edit a beneficiary. The account is looked up with the bank as soon as a bank and
 * ten digits are entered, and the holder's name is shown for confirmation before saving.
 */
export function BeneficiaryFormDialog({ banks, existing, trigger, onSaved }: BeneficiaryFormDialogProps) {
  const [open, setOpen] = useState(false);
  const isEdit = existing !== undefined;
  const initial = existing?.values ?? EMPTY;
  const initialLookup: Lookup = existing
    ? {
        status: "found",
        accountName: existing.accountName,
        key: lookupKey(existing.values.bankCode, existing.values.accountNumber),
      }
    : { status: "idle" };

  const [formError, setFormError] = useState<string>();
  const [lookup, setLookup] = useState<Lookup>(initialLookup);
  const form = useForm<BeneficiaryValues>({ resolver: zodResolver(beneficiarySchema), defaultValues: initial });
  const { errors, isSubmitting } = form.formState;
  /** Looks the account up when the bank or number changes and both are complete. */
  function checkAccount() {
    const { bankCode, accountNumber } = form.getValues();
    const number = accountNumber.trim();
    const key = lookupKey(bankCode, number);
    if ((lookup.status === "checking" || lookup.status === "found") && lookup.key === key) return;
    if (!bankCode || !/^\d{10}$/.test(number)) {
      setLookup({ status: "idle" });
      return;
    }
    if (initialLookup.status === "found" && key === initialLookup.key) {
      setLookup(initialLookup);
      return;
    }

    setLookup({ status: "checking", key });
    form.clearErrors("accountNumber");
    void lookUpAccountAction({ bankCode, accountNumber: number }).then(
      (result) => {
        if (!stillOnScreen(key)) return;
        if (result.status === "success") {
          setLookup({ status: "found", accountName: result.accountName, key });
          if (!form.getValues("name").trim()) form.setValue("name", result.accountName, { shouldValidate: true });
          return;
        }
        showLookupFailure(
          result.fieldErrors?.accountNumber ?? result.fieldErrors?.bankCode ?? result.message ?? LOOKUP_FAILED_MESSAGE,
        );
      },
      () => {
        if (stillOnScreen(key)) showLookupFailure(LOOKUP_FAILED_MESSAGE);
      },
    );
  }

  /** False when the bank or number changed while we waited: the answer is for details no longer on screen. */
  function stillOnScreen(key: string) {
    const current = form.getValues();
    return lookupKey(current.bankCode, current.accountNumber.trim()) === key;
  }

  function showLookupFailure(message: string) {
    setLookup({ status: "failed" });
    form.setError("accountNumber", { type: "server", message });
  }

  function reset() {
    form.reset(initial);
    setLookup(initialLookup);
    setFormError(undefined);
  }

  async function onSubmit(values: BeneficiaryValues) {
    setFormError(undefined);
    if (lookup.status !== "found") {
      setFormError("We need to confirm the account holder first. Check the bank and account number.");
      return;
    }
    const result: SaveResult = existing
      ? await updateBeneficiaryAction(existing.id, existing.values, values)
      : await createBeneficiaryAction(values);
    if (result.status === "success") {
      setOpen(false);
      reset();
      onSaved(result.id);
      return;
    }
    applyFieldErrors(form.setError, result.fieldErrors);
    setFormError(result.message);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="text-center text-xl font-medium">
            {isEdit ? "Edit beneficiary" : "Add beneficiary"}
          </DialogTitle>
          <DialogDescription className="text-center">
            We check the account with the bank and show the holder&apos;s name before you save. Saving moves no money.
          </DialogDescription>
        </DialogHeader>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
          <FormAlert message={formError} />
          <SelectField
            label="Bank name"
            placeholder="Choose the bank"
            options={banks.map((bank) => ({ value: bank.code, label: bank.name }))}
            registration={form.register("bankCode", { onChange: checkAccount })}
            error={errors.bankCode?.message}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid content-start gap-1.5">
              <TextField
                label="Account number (10 digits)"
                inputMode="numeric"
                autoComplete="off"
                placeholder="e.g. 0123456789"
                registration={form.register("accountNumber", { onChange: checkAccount })}
                error={errors.accountNumber?.message}
              />
              <AccountHolder lookup={lookup} />
            </div>
            <SelectField
              label="Category"
              placeholder="Choose a category"
              options={CATEGORY_OPTIONS}
              registration={form.register("category")}
              error={errors.category?.message}
            />
          </div>
          <TextField
            label="Beneficiary name"
            hint="How you'll recognise them, e.g. Mama or Landlord."
            registration={form.register("name")}
            error={errors.name?.message}
          />
          <TextField
            label="Payment narration (optional)"
            placeholder="e.g. Payment for rent"
            registration={form.register("narration")}
            error={errors.narration?.message}
          />
          <DialogFooter className="mt-2">
            <Button type="submit" size="xl" className="w-full" disabled={isSubmitting || lookup.status === "checking"}>
              {isSubmitting ? "Saving…" : isEdit ? "Save changes" : "Save beneficiary"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** The bank's name for the account, announced as it arrives. */
function AccountHolder({ lookup }: { lookup: Lookup }) {
  return (
    <p role="status" className="min-h-5 text-sm">
      {lookup.status === "checking" && (
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
          Checking the account…
        </span>
      )}
      {lookup.status === "found" && (
        <span className="flex items-center gap-1.5 font-medium text-success">
          <CircleCheck aria-hidden="true" className="size-4" />
          <span className="sr-only">Account holder: </span>
          {lookup.accountName}
        </span>
      )}
    </p>
  );
}
