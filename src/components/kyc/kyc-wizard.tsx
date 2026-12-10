"use client";

import { ChevronLeft, CircleCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { KycStatus } from "@/lib/api/kyc";

import { IdentityStep } from "./identity-step";
import { KycStepper, type KycStepId } from "./kyc-stepper";
import { LivenessStep } from "./liveness-step";
import { ProfileStep } from "./profile-step";

type KycWizardProps = {
  initialKyc: KycStatus;
  profile: { country: KycStatus["country"]; phoneNumber: string | null };
};

/** The KYC journey: profile, then identity number, then selfie. Resumes at the API's next step. */
export function KycWizard({ initialKyc, profile }: KycWizardProps) {
  const [kyc, setKyc] = useState(initialKyc);
  const [savedProfile, setSavedProfile] = useState(profile);
  // Lets the user go back to fix their phone number from the identity step.
  const [editingProfile, setEditingProfile] = useState(false);

  const step: KycStepId | null = editingProfile ? "profile" : kyc.nextStep;
  const completed = completedSteps(kyc);

  function update(next: KycStatus) {
    setKyc(next);
    setEditingProfile(false);
  }

  return (
    <div className="grid gap-6 rounded-2xl border bg-card p-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <aside className="grid content-start justify-items-center gap-10 rounded-2xl bg-info-surface px-6 py-10">
        <UserRound aria-hidden="true" className="size-16 text-muted-foreground" />
        <KycStepper current={step} completed={completed} />
      </aside>
      <section aria-live="polite" className="grid content-start gap-4 rounded-2xl border bg-muted p-2">
        {step === "identity" && kyc.status !== "action_required" && !kyc.identity && (
          <div className="px-4 pt-2">
            <Button type="button" variant="ghost" onClick={() => setEditingProfile(true)}>
              <ChevronLeft aria-hidden="true" />
              Previous
            </Button>
          </div>
        )}
        <div className="rounded-2xl border bg-card px-6 py-10 sm:px-16">
          {step === "profile" && (
            <ProfileStep
              defaults={savedProfile}
              countryLocked={kyc.status !== "not_started"}
              onSaved={(next) => {
                setSavedProfile((current) => ({ ...current, country: next.country }));
                update(next);
              }}
            />
          )}
          {step === "identity" && (
            <IdentityStep
              idTypes={kyc.identityNumberTypes}
              failed={kyc.failure === "identity_not_verified"}
              onChecked={update}
            />
          )}
          {step === "liveness" && <LivenessStep failed={kyc.failure === "liveness_failed"} onChecked={update} />}
          {step === null && <Approved kyc={kyc} />}
        </div>
      </section>
    </div>
  );
}

function completedSteps(kyc: KycStatus): ReadonlySet<KycStepId> {
  const done = new Set<KycStepId>();
  if (kyc.nextStep !== "profile") done.add("profile");
  if (kyc.identity) done.add("identity");
  if (kyc.livenessVerifiedAt) done.add("liveness");
  return done;
}

function Approved({ kyc }: { kyc: KycStatus }) {
  return (
    <div role="status" className="grid justify-items-center gap-4 text-center">
      <CircleCheck aria-hidden="true" className="size-16 text-success" />
      <h2 className="text-2xl font-medium">Identity approved</h2>
      <p className="max-w-md text-muted-foreground">
        Your {kyc.identity?.type.toUpperCase()} ({kyc.identity?.maskedNumber}) and selfie check have been verified.
        Every PaySplit feature available in your country is now unlocked.
      </p>
      <Button asChild size="xl" className="w-full max-w-sm">
        <Link href="/dashboard">Continue to dashboard</Link>
      </Button>
    </div>
  );
}
