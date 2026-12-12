/** Label and value pairs in a responsive grid. */
export function DetailsList({ items }: { items: readonly (readonly [string, React.ReactNode])[] }) {
  return (
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([term, value]) => (
        <div key={term} className="grid content-start gap-1">
          <dt className="text-sm text-muted-foreground">{term}</dt>
          <dd className="break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
