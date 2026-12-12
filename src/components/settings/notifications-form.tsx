"use client";

import { CircleCheck } from "lucide-react";
import { useId, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { FormAlert } from "@/components/form/form-alert";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { updateNotificationsAction } from "@/features/settings/actions";
import { notificationsSchema, type NotificationsValues } from "@/features/settings/schemas";

/** The salary and transfer email switch. Alerts that need the user to act always go out. */
export function NotificationsForm({ defaults }: { defaults: NotificationsValues }) {
  const id = useId();
  const form = useForm<NotificationsValues>({ resolver: zodResolver(notificationsSchema), defaultValues: defaults });
  const { isSubmitting, isDirty } = form.formState;
  const [formError, setFormError] = useState<string>();
  const [saved, setSaved] = useState(false);

  async function onSubmit(values: NotificationsValues) {
    setFormError(undefined);
    setSaved(false);
    const result = await updateNotificationsAction(values);
    if (result.status === "success") {
      form.reset(values);
      setSaved(true);
      return;
    }
    setFormError(result.message);
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid max-w-xl gap-4">
      <FormAlert message={formError} />
      {saved && (
        <Alert role="status">
          <CircleCheck aria-hidden="true" />
          <AlertDescription>Your email preferences are saved.</AlertDescription>
        </Alert>
      )}
      <div className="flex items-start gap-3">
        <input
          id={id}
          type="checkbox"
          role="switch"
          aria-describedby={`${id}-hint`}
          className="mt-1 size-5 shrink-0 accent-primary outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          {...form.register("activityEmails")}
        />
        <div className="grid gap-1">
          <label htmlFor={id} className="font-medium">
            Salary and transfer emails
          </label>
          <p id={`${id}-hint`} className="text-sm text-muted-foreground">
            An email when salary arrives and when a transfer to a beneficiary is sent.
          </p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">
        We always email you about failed or reversed transfers, sign-ins, password changes and identity verification.
      </p>
      <Button type="submit" size="lg" variant="outline" className="w-fit" disabled={isSubmitting || !isDirty}>
        {isSubmitting ? "Saving…" : "Save preferences"}
      </Button>
    </form>
  );
}
