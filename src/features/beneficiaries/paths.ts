/** Where wallets and beneficiaries live. */
export const DESTINATIONS_PATH = "/destinations";

export function beneficiaryPath(id: string): `/destinations/beneficiaries/${string}` {
  return `${DESTINATIONS_PATH}/beneficiaries/${encodeURIComponent(id)}`;
}
