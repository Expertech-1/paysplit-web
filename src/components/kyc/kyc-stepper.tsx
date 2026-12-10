import { Check, Circle } from "lucide-react";

import { cn } from "@/lib/utils";

export type KycStepId = "profile" | "identity" | "liveness";

const STEPS: { id: KycStepId; label: string }[] = [
  { id: "profile", label: "Profile basics" },
  { id: "identity", label: "Identity verification" },
  { id: "liveness", label: "Biometric liveness" },
];

type StepState = "done" | "current" | "upcoming";

/** Where the user is in KYC. State is shown by icon and text, not colour alone. */
export function KycStepper({ current, completed }: { current: KycStepId | null; completed: ReadonlySet<KycStepId> }) {
  return (
    <ol className="grid gap-6" aria-label="Verification steps">
      {STEPS.map((step) => {
        const state: StepState = completed.has(step.id) ? "done" : step.id === current ? "current" : "upcoming";
        return (
          <li
            key={step.id}
            aria-current={state === "current" ? "step" : undefined}
            className="grid justify-items-center gap-2 text-center"
          >
            <StepIcon state={state} />
            <span
              className={cn(
                "text-lg",
                state === "current" && "font-medium text-primary",
                state === "done" && "text-foreground",
                state === "upcoming" && "text-muted-foreground",
              )}
            >
              {step.label}
              <span className="sr-only">{STATE_TEXT[state]}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const STATE_TEXT: Record<StepState, string> = {
  done: " (completed)",
  current: " (current step)",
  upcoming: " (not started)",
};

function StepIcon({ state }: { state: StepState }) {
  if (state === "done") {
    return (
      <span className="flex size-6 items-center justify-center rounded-full bg-foreground text-background">
        <Check aria-hidden="true" className="size-4" />
      </span>
    );
  }
  if (state === "current") {
    return (
      <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <Check aria-hidden="true" className="size-4" />
      </span>
    );
  }
  return <Circle aria-hidden="true" className="size-6 text-muted-foreground" />;
}
