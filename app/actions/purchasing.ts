"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { ApiError } from "@/lib/api";
import { erpFetch } from "@/lib/erp";
import type { FormState, PurchaseBill, PurchaseOrder, PurchaseReturn } from "@/lib/types";

// ---------- helpers ----------

function text(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
}
const req = (fd: FormData, key: string) => text(fd, key) ?? "";
const enc = (fd: FormData, key = "id") => encodeURIComponent(req(fd, key));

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

type LineInput = {
  productId: string;
  quantity: string;
  unitCost: string;
  discountPercent?: string;
  taxPercent?: string;
  purchaseOrderLineId?: string | null;
};

/** Lines arrive as JSON from the line editor; numbers are sent as typed so the API validates them. */
function parseLines(fd: FormData) {
  let raw: LineInput[] = [];
  try {
    const parsed = JSON.parse(req(fd, "lines") || "[]");
    raw = Array.isArray(parsed) ? parsed : [];
  } catch {
    raw = [];
  }
  const n = (v: string | undefined) => (v === undefined || v.trim() === "" ? 0 : Number(v));
  return raw
    .filter((l) => l.productId)
    .map((l) => ({
      productId: l.productId,
      quantity: Number(l.quantity),
      unitCost: n(l.unitCost),
      discountPercent: n(l.discountPercent),
      taxPercent: n(l.taxPercent),
      purchaseOrderLineId: l.purchaseOrderLineId || null,
    }));
}

/** Required dropdowns: checked here so an empty id is never sent (the API can't parse ""). */
function requireSupplierAndWarehouse(fd: FormData): FormState | null {
  const fieldErrors: Record<string, string[]> = {};
  if (!text(fd, "supplierId")) fieldErrors.supplierId = ["Choose a supplier."];
  if (!text(fd, "warehouseId")) fieldErrors.warehouseId = ["Choose a warehouse."];
  return Object.keys(fieldErrors).length ? { message: "Please fix the highlighted fields.", fieldErrors } : null;
}

// ---------- Purchase orders ----------

export async function savePurchaseOrder(_p: FormState, fd: FormData): Promise<FormState> {
  const missing = requireSupplierAndWarehouse(fd);
  if (missing) return missing;
  const id = text(fd, "id");
  const lines = parseLines(fd);
  if (!lines.length) return { message: "Add at least one product." };
  const body = {
    supplierId: req(fd, "supplierId"),
    warehouseId: req(fd, "warehouseId"),
    orderDate: text(fd, "orderDate"),
    expectedDate: text(fd, "expectedDate"),
    notes: text(fd, "notes"),
    lines,
  };
  return run(
    () =>
      id
        ? erpFetch<PurchaseOrder>(`/api/purchases/orders/${encodeURIComponent(id)}`, { method: "PUT", body })
        : erpFetch<PurchaseOrder>("/api/purchases/orders", { method: "POST", body }),
    "Order saved.",
    (order) => `/purchases/orders/${order.id}`,
  );
}

export async function approveOrder(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/purchases/orders/${enc(fd)}/approve`, { method: "POST" }), "Order approved. You can now receive goods against it.");
}

export async function cancelOrder(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/purchases/orders/${enc(fd)}/cancel`, { method: "POST" }), "Order cancelled.");
}

export async function closeOrder(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/purchases/orders/${enc(fd)}/close`, { method: "POST" }), "Order closed. Nothing more will be received.");
}

/** "Receive goods": a draft bill for everything still outstanding on the order. */
export async function receiveOrder(_p: FormState, fd: FormData) {
  return run(
    () => erpFetch<PurchaseBill>(`/api/purchases/orders/${enc(fd)}/bill`, { method: "POST" }),
    "Draft bill created.",
    (bill) => `/purchases/bills/${bill.id}`,
  );
}

// ---------- Bills ----------

export async function savePurchaseBill(_p: FormState, fd: FormData): Promise<FormState> {
  const missing = requireSupplierAndWarehouse(fd);
  if (missing) return missing;
  const id = text(fd, "id");
  const lines = parseLines(fd);
  if (!lines.length) return { message: "Add at least one product." };
  const body = {
    supplierId: req(fd, "supplierId"),
    warehouseId: req(fd, "warehouseId"),
    purchaseOrderId: text(fd, "purchaseOrderId"),
    billDate: text(fd, "billDate"),
    dueDate: text(fd, "dueDate"),
    supplierInvoiceNumber: text(fd, "supplierInvoiceNumber"),
    notes: text(fd, "notes"),
    lines,
    post: fd.get("post") === "true",
  };
  return run(
    () =>
      id
        ? erpFetch<PurchaseBill>(`/api/purchases/bills/${encodeURIComponent(id)}`, { method: "PUT", body })
        : erpFetch<PurchaseBill>("/api/purchases/bills", { method: "POST", body }),
    body.post ? "Bill posted." : "Draft saved.",
    (bill) => `/purchases/bills/${bill.id}`,
  );
}

export async function postBill(_p: FormState, fd: FormData) {
  return run(
    () => erpFetch(`/api/purchases/bills/${enc(fd)}/post`, { method: "POST" }),
    "Bill posted: stock received and the supplier balance updated.",
  );
}

export async function deleteBill(_p: FormState, fd: FormData): Promise<FormState> {
  return run(() => erpFetch(`/api/purchases/bills/${enc(fd)}`, { method: "DELETE" }), "Draft deleted.", () => "/purchases/bills");
}

export async function voidBill(_p: FormState, fd: FormData) {
  return run(
    () => erpFetch(`/api/purchases/bills/${enc(fd)}/void`, { method: "POST", body: { reason: req(fd, "reason") } }),
    "Bill voided: stock and supplier balance reversed.",
  );
}

// ---------- Returns ----------

export async function createPurchaseReturn(_p: FormState, fd: FormData): Promise<FormState> {
  let lines: { purchaseBillLineId: string; quantity: number }[] = [];
  try {
    const parsed = JSON.parse(req(fd, "lines") || "[]") as { purchaseBillLineId: string; quantity: string }[];
    lines = parsed.filter((l) => l.quantity.trim() !== "" && Number(l.quantity) !== 0).map((l) => ({ ...l, quantity: Number(l.quantity) }));
  } catch {
    lines = [];
  }
  if (!lines.length) return { message: "Enter a quantity to return on at least one line." };
  const body = {
    purchaseBillId: req(fd, "purchaseBillId"),
    returnDate: text(fd, "returnDate"),
    reason: req(fd, "reason"),
    lines,
  };
  return run(
    () => erpFetch<PurchaseReturn>("/api/purchases/returns", { method: "POST", body }),
    "Return recorded.",
    (ret) => `/purchases/returns/${ret.id}`,
  );
}
