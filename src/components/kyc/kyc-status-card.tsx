import { CircleAlert, CircleCheck, Clock, Lock } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { KYC_FAILURE_MESSAGES } from "@/features/kyc/messages";
import type { KycStatus } from "@/lib/api/kyc";
import { cn } from "@/lib/utils";

const STATUS: Record<KycStatus["status"], { label: string; icon: typeof Clock; tone: string }> = {
  not_started: { label: "Not started", icon: Clock, tone: "bg-secondary text-secondary-foreground" },
  in_progress: { label: "In progress", icon: Clock, tone: "bg-secondary text-secondary-foreground" },
  action_required: { label: "Action required", icon: CircleAlert, tone: "bg-destructive-surface text-destructive" },
  approved: { label: "Approved", icon: CircleCheck, tone: "bg-success-surface text-success" },
};

const NEXT_STEP_TEXT: Record<NonNullable<KycStatus["nextStep"]>, string> = {
  profile: "Add your country and phone number to start.",
  identity: "Verify your BVN or NIN.",
  liveness: "Take a quick selfie to finish.",
};

/** FR-02 and FR-05: the user's verification status, what it locks, and the next step. */
export function KycStatusCard({ kyc }: { kyc: KycStatus }) {
  const status = STATUS[kyc.status];
  const Icon = status.icon;

  return (
    <section aria-labelledby="kyc-heading" className="grid gap-4 rounded-2xl border bg-card p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="kyc-heading" className="text-lg font-semibold">
          Identity verification
        </h2>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium", status.tone)}>
          <Icon aria-hidden="true" className="size-4" />
          {status.label}
        </span>
      </div>
      {kyc.status === "approved" ? (
        <p className="text-muted-foreground">
          Verified with your {kyc.identity?.type.toUpperCase()} {kyc.identity?.maskedNumber}. Financial features are
          unlocked.
        </p>
      ) : (
        <>
          <p className="text-muted-foreground">
            {kyc.failure ? KYC_FAILURE_MESSAGES[kyc.failure] : kyc.nextStep && NEXT_STEP_TEXT[kyc.nextStep]}
          </p>
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            Until you&apos;re verified you can set up wallets, beneficiaries and draft split rules, but you can&apos;t
            receive salary, run splits or send money.
          </p>
          <Button asChild size="lg" className="w-fit">
            <Link href="/verify">{kyc.status === "not_started" ? "Start verification" : "Continue verification"}</Link>
          </Button>
        </>
      )}
    </section>
  );
}
