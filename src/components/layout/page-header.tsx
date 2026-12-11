import Link from "next/link";

type Crumb = { label: string; href?: string };

/** Page title with its breadcrumb trail; the last crumb is the current page. */
export function PageHeader({ title, crumbs }: { title: string; crumbs: readonly Crumb[] }) {
  return (
    <div className="grid gap-1">
      <h1 className="text-2xl font-medium">{title}</h1>
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap gap-2 text-sm text-muted-foreground">
          {crumbs.map((crumb, index) => (
            <li key={crumb.label} className="flex gap-2">
              {index > 0 && <span aria-hidden="true">/</span>}
              {crumb.href ? (
                <Link href={crumb.href} className="text-primary hover:underline">
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current="page">{crumb.label}</span>
              )}
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
