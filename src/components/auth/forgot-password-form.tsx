"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { AuthSwitchLink } from "@/components/auth/auth-switch-link";
import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { forgotPasswordAction } from "@/features/auth/actions";
import { emailOnlySchema, type EmailOnlyInput } from "@/features/auth/schemas";

/** Asks for a reset link. The answer is the same whether or not the email has an account. */
export function ForgotPasswordForm() {
  const [formError, setFormError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const form = useForm<EmailOnlyInput>({ resolver: zodResolver(emailOnlySchema), defaultValues: { email: "" } });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: EmailOnlyInput) {
    setFormError(undefined);
    const result = await forgotPasswordAction(values);
    if (result.status === "success") {
      setSentTo(values.email);
      return;
    }
    applyFieldErrors(form.setError, result.fieldErrors);
    setFormError(result.message);
  }

  if (sentTo) {
    return (
      <div role="status" className="grid gap-4 text-center">
        <MailCheck aria-hidden="true" className="mx-auto size-10 text-success" />
        <h2 className="text-lg font-semibold">Check your email</h2>
        <p className="text-sm text-muted-foreground">
          If {sentTo} has a PaySplit account, a reset link is on its way. The link works once, for 30 minutes.
        </p>
        <AuthSwitchLink prompt="Remembered it?" href="/login">
          Sign in
        </AuthSwitchLink>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <FormAlert message={formError} />
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="Enter your email"
        registration={form.register("email")}
        error={errors.email?.message}
      />
      <Button type="submit" size="xl" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Sending…" : "Send reset link"}
      </Button>
      <AuthSwitchLink prompt="Remembered it?" href="/login">
        Sign in
      </AuthSwitchLink>
    </form>
  );
}
