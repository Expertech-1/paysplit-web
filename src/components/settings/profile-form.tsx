"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { SelectField } from "@/components/form/select-field";
import { TextField } from "@/components/form/text-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { saveProfileAction } from "@/features/kyc/actions";
import { COUNTRY_OPTIONS, profileSchema, type ProfileValues } from "@/features/kyc/schemas";

const COUNTRY_SELECT_OPTIONS = COUNTRY_OPTIONS.map((country) => ({ value: country.code, label: country.name }));

type ProfileFormProps = {
  defaults: { country: ProfileValues["country"] | null; phoneNumber: string | null };
  countryLocked: boolean;
};

/** Country and phone number, the same profile the KYC flow sets up. */
export function ProfileForm({ defaults, countryLocked }: ProfileFormProps) {
  const router = useRouter();
  const form = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { country: defaults.country ?? "NG", phoneNumber: defaults.phoneNumber ?? "" },
  });
  const { errors, isSubmitting } = form.formState;
  const [formError, setFormError] = useState<string>();
  const [saved, setSaved] = useState(false);

  async function onSubmit(values: ProfileValues) {
    setFormError(undefined);
    setSaved(false);
    const result = await saveProfileAction(values);
    if (result.status === "success") {
      form.reset(values);
      setSaved(true);
      // The account summary shows the KYC step this save may have moved on.
      router.refresh();
      return;
    }
    applyFieldErrors(form.setError, result.fieldErrors);
    setFormError(result.message);
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid max-w-md gap-4">
      <FormAlert message={formError} />
      {saved && (
        <Alert role="status">
          <CircleCheck aria-hidden="true" />
          <AlertDescription>Your profile is saved.</AlertDescription>
        </Alert>
      )}
      <SelectField
        label="Country"
        placeholder="Choose your country"
        options={COUNTRY_SELECT_OPTIONS}
        disabled={countryLocked}
        hint={
          countryLocked
            ? "Your country is locked because identity verification has started."
            : "PaySplit is available in Nigeria for now."
        }
        registration={form.register("country")}
        error={errors.country?.message}
      />
      <TextField
        label="Mobile phone number"
        type="tel"
        autoComplete="tel"
        inputMode="tel"
        placeholder="0803 123 4567"
        registration={form.register("phoneNumber")}
        error={errors.phoneNumber?.message}
      />
      <Button type="submit" size="lg" className="w-fit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
