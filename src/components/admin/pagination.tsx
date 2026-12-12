import Link from "next/link";

import { PAGE_SIZE } from "@/features/admin/schemas";

type PaginationProps = {
  page: number;
  total: number;
  /** The list's path and its current filters; the page number is added to them. */
  path: string;
  params: Record<string, string | undefined>;
};

/** "Showing 21–40 of 75" with previous and next links that keep the filters. */
export function Pagination({ page, total, path, params }: PaginationProps) {
  if (total === 0) return null;
  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1);
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);
  const href = (target: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value) query.set(key, value);
    if (target > 1) query.set("page", String(target));
    const text = query.toString();
    return text ? `${path}?${text}` : path;
  };

  return (
    <nav aria-label="Pages" className="flex flex-wrap items-center justify-between gap-3 text-sm">
      <p className="text-muted-foreground">
        {first > total ? `No results on page ${page}` : `Showing ${first}–${last} of ${total}`}
      </p>
      <div className="flex gap-2">
        {page > 1 && (
          <Link href={href(page - 1)} className="rounded-md border px-3 py-2 font-medium hover:bg-muted">
            Previous page
          </Link>
        )}
        {page < pages && (
          <Link href={href(page + 1)} className="rounded-md border px-3 py-2 font-medium hover:bg-muted">
            Next page
          </Link>
        )}
      </div>
    </nav>
  );
}
