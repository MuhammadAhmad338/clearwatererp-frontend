import "server-only";
import { ApiError } from "./api";
import { erpFetch } from "./erp";
import { P, can } from "./permissions";
import type { Me, PartyDto, PartyKind, TenantDto } from "./types";

export async function getCompanyName() {
  return (await erpFetch<TenantDto>("/api/tenant")).name;
}

/**
 * Contact details for the supplier/customer block on a printout. Optional: if the user can't
 * view suppliers/customers, the document still prints with just the name from the document.
 */
export async function getPartyForPrint(user: Me, kind: PartyKind, id: string): Promise<PartyDto | null> {
  const permission = kind === "customers" ? P.CustomersView : P.SuppliersView;
  if (!can(user, permission)) return null;
  try {
    return await erpFetch<PartyDto>(`/api/${kind}/${encodeURIComponent(id)}`);
  } catch (err) {
    if (err instanceof ApiError) return null;
    throw err;
  }
}

export function partyLines(p: PartyDto | null) {
  if (!p) return [];
  return [
    p.contactPerson && `Attn: ${p.contactPerson}`,
    p.address,
    [p.phone, p.email].filter(Boolean).join(" · ") || null,
    p.taxNumber && `Tax no: ${p.taxNumber}`,
  ];
}
