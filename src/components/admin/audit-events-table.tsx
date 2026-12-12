import { DataTable } from "@/components/lists/section";
import { fullName } from "@/features/admin/labels";
import type { AuditEvent } from "@/lib/api/admin";
import { formatDateTime } from "@/lib/format/date";

/** The insert-only audit log, newest first. Metadata is shown as text, never as markup. */
export function AuditEventsTable({ events }: { events: AuditEvent[] }) {
  return (
    <DataTable caption="Audit events, newest first" head={["When", "Action", "By", "About", "From", "Details"]} minWidth="min-w-[960px]">
      {events.map((event) => (
        <tr key={event.id} className="align-top">
          <td className="px-4 py-3 whitespace-nowrap">{formatDateTime(event.occurredAt)}</td>
          <th scope="row" className="px-4 py-3 font-mono text-xs font-medium">
            {event.action}
          </th>
          <td className="px-4 py-3">
            {event.actor ? (
              <>
                {fullName(event.actor)}
                {event.actor.role === "admin" && <span className="text-muted-foreground"> (admin)</span>}
                <span className="block text-muted-foreground">{event.actor.email}</span>
              </>
            ) : (
              <span className="text-muted-foreground">PaySplit</span>
            )}
          </td>
          <td className="px-4 py-3">
            {event.subjectType ? (
              <>
                {event.subjectType}
                <span className="block font-mono text-xs break-all text-muted-foreground">{event.subjectId}</span>
              </>
            ) : (
              <span className="text-muted-foreground">None</span>
            )}
          </td>
          <td className="px-4 py-3">
            {event.ip ?? <span className="text-muted-foreground">Unknown</span>}
          </td>
          <td className="max-w-sm px-4 py-3">
            {Object.keys(event.metadata).length > 0 ? (
              <code className="block font-mono text-xs break-all whitespace-pre-wrap">{JSON.stringify(event.metadata, null, 1)}</code>
            ) : (
              <span className="text-muted-foreground">None</span>
            )}
          </td>
        </tr>
      ))}
    </DataTable>
  );
}
