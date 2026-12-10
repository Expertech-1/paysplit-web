"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { applyFieldErrors } from "@/components/form/apply-field-errors";
import { FormAlert } from "@/components/form/form-alert";
import { TextField } from "@/components/form/text-field";
import { Button } from "@/components/ui/button";
import { resendVerificationAction, verifyEmailAction } from "@/features/auth/actions";
import { emailOnlySchema, type EmailOnlyInput } from "@/features/auth/schemas";

const CONNECTION_LOST = "We lost the connection. Check your internet and try again.";

const MISSING_TOKEN = "This link is missing its code. Open the link from the email again, or ask for a new one below.";

/**
 * Confirms the emailed token only when the user presses the button, so link scanners that
 * open the URL cannot use up the single-use token.
 */
export function VerifyEmailForm({ token }: { token?: string }) {
  const [state, setState] = useState<"idle" | "verifying" | "verified">("idle");
  const [error, setError] = useState<string | undefined>(token ? undefined : MISSING_TOKEN);

  async function confirm() {
    if (!token) return;
    setError(undefined);
    setState("verifying");
    const result = await verifyEmailAction(token).catch(() => ({ status: "error" as const, message: CONNECTION_LOST }));
    if (result.status === "success") {
      setState("verified");
      return;
    }
    setState("idle");
    setError(result.message);
  }

  if (state === "verified") {
    return (
      <div role="status" className="grid gap-4 text-center">
        <MailCheck aria-hidden="true" className="mx-auto size-10 text-success" />
        <h2 className="text-lg font-semibold">Email verified</h2>
        <p className="text-sm text-muted-foreground">
          Next, verify your identity so you can use PaySplit&apos;s money features.
        </p>
        <Button asChild size="xl">
          <Link href="/verify">Continue to identity verification</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <FormAlert message={error} />
      {token && (
        <Button type="button" size="xl" onClick={confirm} disabled={state === "verifying"}>
          {state === "verifying" ? "Confirming…" : "Confirm my email"}
        </Button>
      )}
      {error && <ResendVerification />}
    </div>
  );
}

function ResendVerification() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string>();
  const form = useForm<EmailOnlyInput>({ resolver: zodResolver(emailOnlySchema), defaultValues: { email: "" } });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: EmailOnlyInput) {
    setFormError(undefined);
    const result = await resendVerificationAction(values);
    if (result.status === "success") {
      setSent(true);
      return;
    }
    applyFieldErrors(form.setError, result.fieldErrors);
    setFormError(result.message);
  }

  if (sent) {
    return (
      <p role="status" className="text-center text-sm text-muted-foreground">
        If that email has an unverified PaySplit account, a new link is on its way. It works for 24 hours.
      </p>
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
      <Button type="submit" size="xl" variant="outline" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Send a new link"}
      </Button>
    </form>
  );
}
