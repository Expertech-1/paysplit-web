/** One headline number on the admin overview. */
export function StatCard({ term, value, detail }: { term: string; value: string; detail?: string }) {
  return (
    <div className="grid content-start gap-1 rounded-2xl border bg-card p-4">
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
      {detail && <dd className="text-sm text-muted-foreground">{detail}</dd>}
    </div>
  );
}
