import Link from "next/link";

import { DataTable } from "@/components/admin/section";
import { StatusBadge } from "@/components/states/status-badge";
import { fullName, INELIGIBLE_REASON, KYC_STATUS, SALARY_ACCOUNT_STATUS } from "@/features/admin/labels";
import { adminUserPath, newPayInPathFor } from "@/features/admin/paths";
import type { AdminUserSummary } from "@/lib/api/admin";
import { formatDate } from "@/lib/format/date";

/**
 * FR-30: customers with their verification status and pay-in eligibility. With `selectForPayIn`
 * only eligible users can be chosen, and the others say why not.
 */
export function UsersTable({ users, selectForPayIn = false }: { users: AdminUserSummary[]; selectForPayIn?: boolean }) {
  return (
    <DataTable
      caption={selectForPayIn ? "Users, with who can get a test pay-in" : "Users, newest first"}
      head={["Name", "Identity", "Salary account", "Test pay-in", "Joined"]}
    >
      {users.map((user) => {
        const kyc = KYC_STATUS[user.kycStatus];
        const salary = SALARY_ACCOUNT_STATUS[user.salaryAccountStatus];
        const { eligible, reason } = user.payInEligibility;
        return (
          <tr key={user.id} className="align-top">
            <th scope="row" className="px-4 py-3 font-normal">
              <Link href={adminUserPath(user.id)} className="font-medium text-primary underline">
                {fullName(user)}
              </Link>
              <span className="block text-muted-foreground">{user.email}</span>
            </th>
            <td className="px-4 py-3">
              <StatusBadge tone={kyc.tone}>{kyc.label}</StatusBadge>
            </td>
            <td className="px-4 py-3">
              <StatusBadge tone={salary.tone}>{salary.label}</StatusBadge>
            </td>
            <td className="px-4 py-3">
              {eligible ? (
                selectForPayIn ? (
                  <Link href={newPayInPathFor(user.id)} className="font-medium text-primary underline">
                    Select {fullName(user)}
                  </Link>
                ) : (
                  <StatusBadge tone="success">Eligible</StatusBadge>
                )
              ) : (
                <span className="text-muted-foreground">{reason ? INELIGIBLE_REASON[reason] : "Not eligible."}</span>
              )}
            </td>
            <td className="px-4 py-3 whitespace-nowrap">{formatDate(user.createdAt)}</td>
          </tr>
        );
      })}
    </DataTable>
  );
}
