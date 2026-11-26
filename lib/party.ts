import { P } from "./permissions";
import type { PartyKind } from "./types";

/** Labels and permissions for customers vs suppliers, which share one set of screens. */
export const PARTY = {
  customers: {
    kind: "customers" as PartyKind,
    path: "/customers",
    api: "/api/customers",
    singular: "Customer",
    plural: "Customers",
    view: P.CustomersView,
    manage: P.CustomersManage,
    payments: P.CustomersPayments,
    balanceLabel: "Receivable",
    owesText: "owes you",
    advanceText: "paid in advance",
    paymentAction: "Receive payment",
    paymentsTitle: "Receipts",
    paymentsDescription: "Money received from customers.",
    paymentNoun: "receipt",
  },
  suppliers: {
    kind: "suppliers" as PartyKind,
    path: "/suppliers",
    api: "/api/suppliers",
    singular: "Supplier",
    plural: "Suppliers",
    view: P.SuppliersView,
    manage: P.SuppliersManage,
    payments: P.SuppliersPayments,
    balanceLabel: "Payable",
    owesText: "you owe",
    advanceText: "advance paid to them",
    paymentAction: "Pay supplier",
    paymentsTitle: "Supplier payments",
    paymentsDescription: "Money paid to suppliers.",
    paymentNoun: "payment",
  },
} as const;

export type PartyConfig = (typeof PARTY)[PartyKind];

/** "1,200.00 owes you" / "300.00 paid in advance" / "Settled" */
export function describeBalance(cfg: PartyConfig, balance: number) {
  if (balance === 0) return "Settled";
  return balance > 0 ? cfg.owesText : cfg.advanceText;
}
