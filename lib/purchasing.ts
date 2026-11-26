import "server-only";
import type { SupplierOption } from "@/components/erp/purchasing/purchase-document-form";
import { erpFetch } from "./erp";
import type { PagedResult, PartyDto, WarehouseDto } from "./types";

/** Active suppliers for the order/bill forms (the API pages at 200). */
export async function getSupplierOptions(): Promise<SupplierOption[]> {
  const res = await erpFetch<PagedResult<PartyDto>>("/api/suppliers?pageSize=200");
  return res.items.map((s) => ({ id: s.id, code: s.code, name: s.name, paymentTermsDays: s.paymentTermsDays }));
}

export function getWarehouses() {
  return erpFetch<WarehouseDto[]>("/api/warehouses");
}
