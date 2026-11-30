import "server-only";
import type { CustomerOption } from "@/components/erp/sales/sales-document-form";
import { erpFetch } from "./erp";
import type { PagedResult, PartyDto } from "./types";

export { getWarehouses } from "./purchasing";

/** Active customers for the sales forms, with what they owe and their limit (for the credit-limit hint). */
export async function getCustomerOptions(): Promise<CustomerOption[]> {
  const res = await erpFetch<PagedResult<PartyDto>>("/api/customers?pageSize=200");
  return res.items.map((c) => ({
    id: c.id,
    code: c.code,
    name: c.name,
    paymentTermsDays: c.paymentTermsDays,
    balance: c.balance,
    creditLimit: c.creditLimit,
    address: c.address,
  }));
}
