"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { updateAdminProfileAction } from "@/features/admin/actions";
import { adminProfileSchema, type AdminProfileValues } from "@/features/admin/schemas";

/** The admin's own name and phone number. */
export function AdminProfileForm({ profile }: { profile: AdminProfileValues }) {
  const form = useForm<AdminProfileValues>({ resolver: zodResolver(adminProfileSchema), defaultValues: profile });
  const { errors, isSubmitting } = form.formState;
  const [formError, setFormError] = useState<string>();
  const [saved, setSaved] = useState(false);

  async function onSubmit(values: AdminProfileValues) {
    setFormError(undefined);
    setSaved(false);
    const result = await updateAdminProfileAction(values);
    if (result.status === "success") {
      form.reset(values);
      setSaved(true);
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
      <TextField label="First name" autoComplete="given-name" registration={form.register("firstName")} error={errors.firstName?.message} />
      <TextField label="Last name" autoComplete="family-name" registration={form.register("lastName")} error={errors.lastName?.message} />
      <TextField
        label="Phone number"
        type="tel"
        autoComplete="tel"
        registration={form.register("phoneNumber")}
        error={errors.phoneNumber?.message}
      />
      <Button type="submit" size="lg" className="w-fit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
