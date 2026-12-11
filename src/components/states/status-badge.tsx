import { cn } from "@/lib/utils";

export type StatusTone = "success" | "danger" | "info" | "neutral";

const TONES: Record<StatusTone, string> = {
  success: "bg-success-surface text-success",
  danger: "bg-destructive-surface text-destructive",
  info: "bg-info-surface text-primary",
  neutral: "bg-secondary text-secondary-foreground",
};

/** A status in words, tinted to match; the label carries the meaning, never the colour alone. */
export function StatusBadge({ tone, children }: { tone: StatusTone; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex rounded-md px-2 py-0.5 text-sm font-medium whitespace-nowrap", TONES[tone])}>
      {children}
    </span>
  );
}
