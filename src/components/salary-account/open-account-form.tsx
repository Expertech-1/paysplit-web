"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { IDENTITY_LABELS, identitySchema, type IdentityValues } from "@/features/kyc/schemas";
import { requestSalaryAccountAction } from "@/features/salary-account/actions";
import type { KycStatus } from "@/lib/api/kyc";

const UNEXPECTED_ERROR = "We couldn't send your request. Check your connection and try again.";

type OpenAccountFormProps = {
  /** The ID the user verified in KYC: the account opens with the same one. */
  identity: NonNullable<KycStatus["identity"]>;
  submitLabel: string;
};

/**
 * The payment provider needs the verified BVN or NIN to open the account. It goes to the API
 * once, is never stored, and leaves the page as soon as it is sent.
 */
export function OpenAccountForm({ identity, submitLabel }: OpenAccountFormProps) {
  const router = useRouter();
  const [formError, setFormError] = useState<string>();
  const form = useForm<IdentityValues>({
    resolver: zodResolver(identitySchema),
    defaultValues: { idType: identity.type, idNumber: "" },
  });
  const { errors, isSubmitting } = form.formState;
  const label = IDENTITY_LABELS[identity.type];
  const lastFour = identity.maskedNumber.slice(-4);

  async function onSubmit(values: IdentityValues) {
    setFormError(undefined);
    let result: Awaited<ReturnType<typeof requestSalaryAccountAction>>;
    try {
      result = await requestSalaryAccountAction(values);
    } catch {
      setFormError(UNEXPECTED_ERROR);
      return;
    } finally {
      form.resetField("idNumber");
    }
    if (result.status === "success") {
      router.refresh();
      return;
    }
    applyFieldErrors(form.setError, result.fieldErrors);
    // The form has no ID type input, so a type mismatch is shown in the alert.
    setFormError(result.fieldErrors?.idType ?? result.message);
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid max-w-md gap-4">
      <FormAlert message={formError} />
      <TextField
        label={`Your ${label.short}`}
        inputMode="numeric"
        autoComplete="off"
        placeholder={`11 digits, ending in ${lastFour}`}
        hint={`Enter the ${label.short} you verified (ending in ${lastFour}). Our banking partner needs it to open the account; PaySplit does not store it.`}
        registration={form.register("idNumber")}
        error={errors.idNumber?.message}
      />
      <Button type="submit" size="lg" className="w-fit" disabled={isSubmitting}>
        {isSubmitting ? "Opening your account…" : submitLabel}
      </Button>
    </form>
  );
}
