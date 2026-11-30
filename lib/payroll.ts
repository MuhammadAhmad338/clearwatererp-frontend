import "server-only";
import { ApiError } from "./api";
import { erpFetch } from "./erp";
import type { Employee, PagedResult, PartyDto } from "./types";

export type Option = { id: string; code: string; name: string };

/** Current employees for the loan and filter dropdowns (the API pages at 200). */
export async function getEmployeeOptions(): Promise<(Option & { payFrequency: Employee["payFrequency"] })[]> {
  const res = await erpFetch<PagedResult<Employee>>("/api/payroll/employees?pageSize=200");
  return res.items.map((e) => ({ id: e.id, code: e.code, name: e.name, payFrequency: e.payFrequency }));
}

/**
 * Customers or suppliers for the cheque form. A role can manage cheques without being allowed to list
 * parties; then the list is empty (the form says so) instead of the page failing.
 */
export async function getPartyOptions(kind: "customers" | "suppliers"): Promise<Option[] | null> {
  try {
    const res = await erpFetch<PagedResult<PartyDto>>(`/api/${kind}?pageSize=200`);
    return res.items.map((p) => ({ id: p.id, code: p.code, name: p.name }));
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) return null;
    throw err;
  }
}
