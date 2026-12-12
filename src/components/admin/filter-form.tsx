import Link from "next/link";
import { useId } from "react";

import { Button } from "@/components/ui/button";

const FIELD =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

/** A GET form for a list's filters, so filtered views are plain links that can be shared. */
export function FilterForm({ path, label, children }: { path: string; label: string; children: React.ReactNode }) {
  return (
    <form method="get" action={path} role="search" aria-label={label} className="grid items-end gap-3 md:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))]">
      {children}
      <div className="flex gap-2">
        <Button type="submit" size="lg">
          Apply
        </Button>
        <Link href={path} className="inline-flex h-10 items-center rounded-md px-3 text-sm font-medium text-primary underline">
          Clear
        </Link>
      </div>
    </form>
  );
}

type FilterInputProps = { label: string; name: string; defaultValue?: string; type?: "search" | "date" };

export function FilterInput({ label, name, defaultValue, type = "search" }: FilterInputProps) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input id={id} name={name} type={type} defaultValue={defaultValue ?? ""} maxLength={100} className={FIELD} />
    </div>
  );
}

type FilterSelectProps = {
  label: string;
  name: string;
  defaultValue?: string;
  /** The first option is "Any"; it sends nothing. */
  options: readonly { value: string; label: string }[];
};

export function FilterSelect({ label, name, defaultValue, options }: FilterSelectProps) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select id={id} name={name} defaultValue={defaultValue ?? ""} className={FIELD}>
        <option value="">Any</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
