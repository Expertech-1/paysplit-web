const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeZone: "Africa/Lagos",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en-NG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Lagos",
});

/** "11 Dec 2026", in Lagos time. */
export function formatDate(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

/** "11 Dec 2026, 13:15", in Lagos time. */
export function formatDateTime(iso: string): string {
  return dateTimeFormatter.format(new Date(iso));
}
