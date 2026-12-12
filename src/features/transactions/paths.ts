export const TRANSACTIONS_PATH = "/transactions";
export const STATEMENT_PATH = `${TRANSACTIONS_PATH}/statement`;

export const transactionPath = (id: string) => `${TRANSACTIONS_PATH}/${encodeURIComponent(id)}`;
export const receiptPath = (id: string) => `${transactionPath(id)}/receipt`;
