import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin overview" };

export default function AdminOverviewPage() {
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold">Admin overview</h1>
      <p className="text-muted-foreground">No admin test runs yet. User and pay-in summaries will appear here.</p>
    </div>
  );
}
