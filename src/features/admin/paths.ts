export const ADMIN_PATH = "/admin";
export const ADMIN_USERS_PATH = "/admin/users";
export const ADMIN_SALARY_PAYMENTS_PATH = "/admin/salary-payments";
export const ADMIN_PAY_INS_PATH = "/admin/pay-ins";
export const ADMIN_NEW_PAY_IN_PATH = "/admin/pay-ins/new";
export const ADMIN_AUDIT_LOG_PATH = "/admin/audit-log";
export const ADMIN_SETTINGS_PATH = "/admin/settings";

export const adminUserPath = (id: string) => `${ADMIN_USERS_PATH}/${encodeURIComponent(id)}`;
export const adminSalaryPaymentPath = (id: string) => `${ADMIN_SALARY_PAYMENTS_PATH}/${encodeURIComponent(id)}`;
export const adminPayInPath = (id: string) => `${ADMIN_PAY_INS_PATH}/${encodeURIComponent(id)}`;
export const newPayInPathFor = (userId: string) => `${ADMIN_NEW_PAY_IN_PATH}?userId=${encodeURIComponent(userId)}`;
