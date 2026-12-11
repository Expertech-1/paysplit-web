import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/page-header";
import { RunNowButton } from "@/components/splits/run-now-button";
import { SplitHistory } from "@/components/splits/split-history";
import { listSplits, previewSplit } from "@/lib/api/splits";
import { requireAccessToken } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Splits" };

export default async function SplitsPage() {
  const caller = { accessToken: await requireAccessToken() };
  const [executions, preview] = await Promise.all([listSplits(caller), previewSplit(caller)]);

  return (
    <div className="grid gap-6">
      <PageHeader title="Splits" crumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Splits" }]} />
      <section aria-labelledby="run-heading" className="grid gap-3 rounded-2xl border bg-card p-4 md:p-6">
        <h2 id="run-heading" className="text-lg font-semibold">
          Run a split now
        </h2>
        <p className="max-w-3xl text-muted-foreground">
          Your salary is split automatically when it arrives. Run Now splits any salary still sitting unallocated in
          your salary account with your active rules. You review the amounts before anything moves.
        </p>
        <RunNowButton preview={preview} />
      </section>
      <SplitHistory executions={executions} />
    </div>
  );
}
