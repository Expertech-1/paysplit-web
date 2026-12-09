"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { AuthSwitchLink } from "@/components/auth/auth-switch-link";
import { FormActionsDivider } from "@/components/auth/form-actions-divider";
import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { registerAction } from "@/features/auth/actions";
import { PASSWORD_HINT, registerSchema, type RegisterInput, type RegisterValues } from "@/features/auth/schemas";

export function RegisterForm() {
  const [formError, setFormError] = useState<string>();
  const [registeredEmail, setRegisteredEmail] = useState<string>();
  const form = useForm<RegisterInput, unknown, RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { firstName: "", lastName: "", email: "", password: "", confirmPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: RegisterValues) {
    setFormError(undefined);
    const result = await registerAction(values);
    if (result.status === "success") {
      setRegisteredEmail(values.email);
      return;
    }
    applyFieldErrors(form.setError, result.fieldErrors);
    setFormError(result.message);
  }

  if (registeredEmail) return <CheckYourEmail email={registeredEmail} />;

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
      <FormAlert message={formError} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="First name"
          autoComplete="given-name"
          placeholder="Enter first name"
          registration={form.register("firstName")}
          error={errors.firstName?.message}
        />
        <TextField
          label="Last name"
          autoComplete="family-name"
          placeholder="Enter last name"
          registration={form.register("lastName")}
          error={errors.lastName?.message}
        />
      </div>
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="Enter your email"
        registration={form.register("email")}
        error={errors.email?.message}
      />
      <TextField
        label="Password"
        type="password"
        autoComplete="new-password"
        placeholder="Create a password"
        hint={PASSWORD_HINT}
        registration={form.register("password")}
        error={errors.password?.message}
      />
      <TextField
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        registration={form.register("confirmPassword")}
        error={errors.confirmPassword?.message}
      />
      <FormActionsDivider />
      <Button type="submit" size="xl" disabled={isSubmitting} className="w-full">
        {isSubmitting ? "Creating your account…" : "Create account"}
      </Button>
      <AuthSwitchLink prompt="Already have an account?" href="/login">
        Sign in
      </AuthSwitchLink>
    </form>
  );
}

function CheckYourEmail({ email }: { email: string }) {
  return (
    <div role="status" className="grid gap-4 text-center">
      <MailCheck aria-hidden="true" className="mx-auto size-10 text-primary" />
      <h2 className="text-lg font-semibold">Check your email</h2>
      <p className="text-sm text-muted-foreground">
        We&apos;ve sent a verification link to <span className="font-medium text-foreground">{email}</span>. Open it
        to finish setting up your account. If you already have an account, sign in instead.
      </p>
      <Button asChild variant="outline" size="xl">
        <Link href="/login">Go to sign in</Link>
      </Button>
    </div>
  );
}
