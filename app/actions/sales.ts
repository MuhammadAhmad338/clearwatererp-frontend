"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { ApiError } from "@/lib/api";
import { erpFetch } from "@/lib/erp";
import type { DeliveryChallan, FormState, SalesInvoice, SalesOrder, SalesReturn } from "@/lib/types";

// ---------- helpers ----------

function text(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
}
const req = (fd: FormData, key: string) => text(fd, key) ?? "";
const enc = (fd: FormData, key = "id") => encodeURIComponent(req(fd, key));
/** Optional number field: "" -> 0 (the API's default), anything else as typed so the API validates it. */
const pct = (fd: FormData, key: string) => {
  const v = text(fd, key);
  return v === null ? 0 : Number(v);
};

function toState(err: unknown): FormState {
  unstable_rethrow(err);
  if (err instanceof ApiError) return { message: err.message, fieldErrors: err.fieldErrors };
  console.error(err);
  return { message: "Something went wrong. Please try again." };
}

/** Runs a call; on success refreshes the page and returns `message`, or redirects to `redirectTo(result)`. */
async function run<T>(call: () => Promise<T>, message: string, redirectTo?: (result: T) => string): Promise<FormState> {
  let result: T;
  try {
    result = await call();
  } catch (err) {
    return toState(err);
  }
  if (redirectTo) redirect(redirectTo(result));
  refresh();
  return { success: true, message };
}

function parseJson<T>(fd: FormData, key: string): T[] {
  try {
    const parsed = JSON.parse(req(fd, key) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

type SalesLineInput = {
  productId: string;
  quantity: string;
  unitPrice: string;
  discountPercent?: string;
  taxPercent?: string;
  salesOrderLineId?: string | null;
  deliveryChallanLineId?: string | null;
};

const num0 = (v: string | undefined) => (v === undefined || v.trim() === "" ? 0 : Number(v));

function parseSalesLines(fd: FormData) {
  return parseJson<SalesLineInput>(fd, "lines")
    .filter((l) => l.productId)
    .map((l) => ({
      productId: l.productId,
      quantity: Number(l.quantity),
      unitPrice: num0(l.unitPrice),
      discountPercent: num0(l.discountPercent),
      taxPercent: num0(l.taxPercent),
      salesOrderLineId: l.salesOrderLineId || null,
      deliveryChallanLineId: l.deliveryChallanLineId || null,
    }));
}

/** Required dropdowns: checked here so an empty id is never sent (the API can't parse ""). */
function requireCustomerAndWarehouse(fd: FormData): FormState | null {
  const fieldErrors: Record<string, string[]> = {};
  if (!text(fd, "customerId")) fieldErrors.customerId = ["Choose a customer."];
  if (!text(fd, "warehouseId")) fieldErrors.warehouseId = ["Choose a warehouse."];
  return Object.keys(fieldErrors).length ? { message: "Please fix the highlighted fields.", fieldErrors } : null;
}

// ---------- Sales orders ----------

export async function saveSalesOrder(_p: FormState, fd: FormData): Promise<FormState> {
  const missing = requireCustomerAndWarehouse(fd);
  if (missing) return missing;
  const id = text(fd, "id");
  // Order lines never refer to other order or challan lines.
  const lines = parseSalesLines(fd).map((l) => ({
    productId: l.productId,
    quantity: l.quantity,
    unitPrice: l.unitPrice,
    discountPercent: l.discountPercent,
    taxPercent: l.taxPercent,
  }));
  if (!lines.length) return { message: "Add at least one product." };
  const body = {
    customerId: req(fd, "customerId"),
    warehouseId: req(fd, "warehouseId"),
    orderDate: text(fd, "orderDate"),
    deliveryDate: text(fd, "deliveryDate"),
    customerReference: text(fd, "customerReference"),
    notes: text(fd, "notes"),
    withholdingTaxPercent: pct(fd, "withholdingTaxPercent"),
    retentionPercent: pct(fd, "retentionPercent"),
    lines,
  };
  return run(
    () =>
      id
        ? erpFetch<SalesOrder>(`/api/sales/orders/${encodeURIComponent(id)}`, { method: "PUT", body })
        : erpFetch<SalesOrder>("/api/sales/orders", { method: "POST", body }),
    "Order saved.",
    (order) => `/sales/orders/${order.id}`,
  );
}

export async function confirmSalesOrder(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/sales/orders/${enc(fd)}/confirm`, { method: "POST" }), "Order confirmed. You can now dispatch and invoice against it.");
}

export async function cancelSalesOrder(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/sales/orders/${enc(fd)}/cancel`, { method: "POST" }), "Order cancelled.");
}

export async function closeSalesOrder(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/sales/orders/${enc(fd)}/close`, { method: "POST" }), "Order closed. Nothing more will be delivered.");
}

/** "Dispatch": a draft challan for everything pending delivery. */
export async function dispatchSalesOrder(_p: FormState, fd: FormData) {
  return run(
    () => erpFetch<DeliveryChallan>(`/api/sales/orders/${enc(fd)}/challan`, { method: "POST" }),
    "Draft challan created.",
    (challan) => `/sales/challans/${challan.id}/edit`,
  );
}

/** "Invoice directly": a draft invoice that delivers and bills everything pending (no challan). */
export async function invoiceSalesOrder(_p: FormState, fd: FormData) {
  return run(
    () => erpFetch<SalesInvoice>(`/api/sales/orders/${enc(fd)}/invoice`, { method: "POST" }),
    "Draft invoice created.",
    (invoice) => `/sales/invoices/${invoice.id}`,
  );
}

// ---------- Delivery challans ----------

export async function saveChallan(_p: FormState, fd: FormData): Promise<FormState> {
  const missing = requireCustomerAndWarehouse(fd);
  if (missing) return missing;
  const id = text(fd, "id");
  const lines = parseJson<{ productId: string; quantity: string; salesOrderLineId?: string | null }>(fd, "lines")
    .filter((l) => l.productId)
    .map((l) => ({ productId: l.productId, quantity: Number(l.quantity), salesOrderLineId: l.salesOrderLineId || null }));
  if (!lines.length) return { message: "Add at least one item." };
  const body = {
    customerId: req(fd, "customerId"),
    warehouseId: req(fd, "warehouseId"),
    salesOrderId: text(fd, "salesOrderId"),
    challanDate: text(fd, "challanDate"),
    vehicleNumber: text(fd, "vehicleNumber"),
    driverName: text(fd, "driverName"),
    deliveryAddress: text(fd, "deliveryAddress"),
    notes: text(fd, "notes"),
    lines,
    post: fd.get("post") === "true",
  };
  return run(
    () =>
      id
        ? erpFetch<DeliveryChallan>(`/api/sales/challans/${encodeURIComponent(id)}`, { method: "PUT", body })
        : erpFetch<DeliveryChallan>("/api/sales/challans", { method: "POST", body }),
    body.post ? "Challan posted." : "Draft saved.",
    (challan) => `/sales/challans/${challan.id}`,
  );
}

export async function postChallan(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/sales/challans/${enc(fd)}/post`, { method: "POST" }), "Challan posted: the goods left the warehouse.");
}

export async function deleteChallan(_p: FormState, fd: FormData): Promise<FormState> {
  return run(() => erpFetch(`/api/sales/challans/${enc(fd)}`, { method: "DELETE" }), "Draft deleted.", () => "/sales/challans");
}

export async function voidChallan(_p: FormState, fd: FormData) {
  return run(
    () => erpFetch(`/api/sales/challans/${enc(fd)}/void`, { method: "POST", body: { reason: req(fd, "reason") } }),
    "Challan voided: the stock was put back.",
  );
}

/** A draft invoice for everything on the challan not yet invoiced (order prices and tax terms). */
export async function invoiceChallan(_p: FormState, fd: FormData) {
  return run(
    () => erpFetch<SalesInvoice>(`/api/sales/challans/${enc(fd)}/invoice`, { method: "POST" }),
    "Draft invoice created.",
    (invoice) => `/sales/invoices/${invoice.id}`,
  );
}

// ---------- Invoices ----------

export async function saveSalesInvoice(_p: FormState, fd: FormData): Promise<FormState> {
  const missing = requireCustomerAndWarehouse(fd);
  if (missing) return missing;
  const id = text(fd, "id");
  const lines = parseSalesLines(fd);
  if (!lines.length) return { message: "Add at least one product." };
  const retentionPercent = pct(fd, "retentionPercent");
  const body = {
    customerId: req(fd, "customerId"),
    warehouseId: req(fd, "warehouseId"),
    salesOrderId: text(fd, "salesOrderId"),
    invoiceDate: text(fd, "invoiceDate"),
    dueDate: text(fd, "dueDate"),
    customerReference: text(fd, "customerReference"),
    notes: text(fd, "notes"),
    withholdingTaxPercent: pct(fd, "withholdingTaxPercent"),
    retentionPercent,
    // The API rejects a retention due date without retention.
    retentionDueDate: retentionPercent ? text(fd, "retentionDueDate") : null,
    lines,
    post: fd.get("post") === "true",
  };
  return run(
    () =>
      id
        ? erpFetch<SalesInvoice>(`/api/sales/invoices/${encodeURIComponent(id)}`, { method: "PUT", body })
        : erpFetch<SalesInvoice>("/api/sales/invoices", { method: "POST", body }),
    body.post ? "Invoice posted." : "Draft saved.",
    (invoice) => `/sales/invoices/${invoice.id}`,
  );
}

export async function postSalesInvoice(_p: FormState, fd: FormData) {
  return run(
    () => erpFetch(`/api/sales/invoices/${enc(fd)}/post`, { method: "POST" }),
    "Invoice posted: the customer balance was updated.",
  );
}

export async function deleteSalesInvoice(_p: FormState, fd: FormData): Promise<FormState> {
  return run(() => erpFetch(`/api/sales/invoices/${enc(fd)}`, { method: "DELETE" }), "Draft deleted.", () => "/sales/invoices");
}

export async function voidSalesInvoice(_p: FormState, fd: FormData) {
  return run(
    () => erpFetch(`/api/sales/invoices/${enc(fd)}/void`, { method: "POST", body: { reason: req(fd, "reason") } }),
    "Invoice voided: stock, challans and the customer balance were reversed.",
  );
}

// ---------- Returns ----------

export async function createSalesReturn(_p: FormState, fd: FormData): Promise<FormState> {
  const lines = parseJson<{ salesInvoiceLineId: string; quantity: string }>(fd, "lines")
    .filter((l) => l.quantity.trim() !== "" && Number(l.quantity) !== 0)
    .map((l) => ({ ...l, quantity: Number(l.quantity) }));
  if (!lines.length) return { message: "Enter a quantity to return on at least one line." };
  const body = {
    salesInvoiceId: req(fd, "salesInvoiceId"),
    warehouseId: text(fd, "warehouseId"),
    returnDate: text(fd, "returnDate"),
    reason: req(fd, "reason"),
    lines,
  };
  return run(
    () => erpFetch<SalesReturn>("/api/sales/returns", { method: "POST", body }),
    "Return recorded.",
    (ret) => `/sales/returns/${ret.id}`,
  );
}
