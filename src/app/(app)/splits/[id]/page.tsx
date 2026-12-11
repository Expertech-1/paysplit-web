import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/layout/page-header";
import { SplitBreakdown } from "@/components/splits/split-breakdown";
import { StatusBadge } from "@/components/states/status-badge";
import { EXECUTION_STATUS, payCycleLabel, TRIGGER_LABELS } from "@/features/splits/labels";
import { SPLITS_PATH } from "@/features/splits/paths";
import { ApiError } from "@/lib/api/http";
import { getSplit, type SplitExecution } from "@/lib/api/splits";
import { requireAccessToken } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";

export const metadata: Metadata = { title: "Split details" };

export default async function SplitPage({ params }: PageProps<"/splits/[id]">) {
  const { id } = await params;
  const execution = await loadSplit(id, await requireAccessToken());
  const status = EXECUTION_STATUS[execution.status];

  return (
    <div className="grid gap-6">
      <PageHeader
        title={`Split of ${formatMoney(execution.salary)}`}
        crumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Splits", href: SPLITS_PATH },
          { label: formatDateTime(execution.createdAt) },
        ]}
      />
      <p className="flex flex-wrap items-center gap-3 text-muted-foreground">
        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
        <span>
          {TRIGGER_LABELS[execution.trigger]}, {payCycleLabel(execution.payCycle)} pay cycle
        </span>
      </p>
      {execution.status === "pending" && (
        <p role="status" className="text-muted-foreground">
          Bank transfers can take a few minutes. Refresh this page to see the latest status.
        </p>
      )}
      <SplitBreakdown execution={execution} />
    </div>
  );
}

async function loadSplit(id: string, accessToken: string): Promise<SplitExecution> {
  try {
    return await getSplit(id, { accessToken });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
}
