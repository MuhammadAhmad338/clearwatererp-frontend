"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { ApiError } from "@/lib/api";
import { erpFetch } from "@/lib/erp";
import type { Bom, FormState, ProductionOrder } from "@/lib/types";

// ---------- helpers ----------

function text(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
}
const req = (fd: FormData, key: string) => text(fd, key) ?? "";
const enc = (fd: FormData, key = "id") => encodeURIComponent(req(fd, key));
const num0 = (v: string | null | undefined) => (v === null || v === undefined || v.trim() === "" ? 0 : Number(v));

function toState(err: unknown): FormState {
  unstable_rethrow(err);
  if (err instanceof ApiError) return { message: err.message, fieldErrors: err.fieldErrors };
  console.error(err);
  return { message: "Something went wrong. Please try again." };
}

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

/** Per-line quantities from a dialog: inputs named "qty_<productionOrderLineId>". Blank or 0 = skip. */
function materialLines(fd: FormData) {
  const lines: { productionOrderLineId: string; quantity: number }[] = [];
  for (const [key, value] of fd.entries()) {
    if (!key.startsWith("qty_") || typeof value !== "string" || value.trim() === "") continue;
    const quantity = Number(value);
    if (quantity !== 0) lines.push({ productionOrderLineId: key.slice(4), quantity });
  }
  return lines;
}

// ---------- Bills of materials ----------

export async function saveBom(_p: FormState, fd: FormData): Promise<FormState> {
  if (!text(fd, "productId")) return { message: "Choose the finished product.", fieldErrors: { productId: ["Choose a product."] } };
  let raw: { componentId: string; quantity: string; wastagePercent?: string; notes?: string }[] = [];
  try {
    const parsed = JSON.parse(req(fd, "lines") || "[]");
    raw = Array.isArray(parsed) ? parsed : [];
  } catch {
    raw = [];
  }
  const lines = raw
    .filter((l) => l.componentId)
    .map((l) => ({
      componentId: l.componentId,
      quantity: Number(l.quantity),
      wastagePercent: num0(l.wastagePercent),
      notes: l.notes?.trim() || null,
    }));
  if (!lines.length) return { message: "Add at least one component." };
  const id = text(fd, "id");
  const body = {
    code: text(fd, "code"),
    name: req(fd, "name"),
    productId: req(fd, "productId"),
    notes: text(fd, "notes"),
    outputQuantity: text(fd, "outputQuantity") === null ? 1 : Number(text(fd, "outputQuantity")),
    labourCostPerUnit: num0(text(fd, "labourCostPerUnit")),
    overheadCostPerUnit: num0(text(fd, "overheadCostPerUnit")),
    isDefault: fd.get("isDefault") === "on",
    isActive: id ? fd.get("isActive") === "on" : true,
    lines,
  };
  return run(
    () =>
      id
        ? erpFetch<Bom>(`/api/manufacturing/boms/${encodeURIComponent(id)}`, { method: "PUT", body })
        : erpFetch<Bom>("/api/manufacturing/boms", { method: "POST", body }),
    "Bill of materials saved.",
    (bom) => `/manufacturing/boms/${bom.id}`,
  );
}

export async function deleteBom(_p: FormState, fd: FormData): Promise<FormState> {
  return run(() => erpFetch(`/api/manufacturing/boms/${enc(fd)}`, { method: "DELETE" }), "Deleted.", () => "/manufacturing/boms");
}

// ---------- Production orders ----------

export async function saveProductionOrder(_p: FormState, fd: FormData): Promise<FormState> {
  const fieldErrors: Record<string, string[]> = {};
  if (!text(fd, "billOfMaterialsId")) fieldErrors.billOfMaterialsId = ["Choose a bill of materials."];
  for (const key of ["rawMaterialWarehouseId", "wipWarehouseId", "finishedGoodsWarehouseId"]) {
    if (!text(fd, key)) fieldErrors[key] = ["Choose a warehouse."];
  }
  if (Object.keys(fieldErrors).length) return { message: "Please fix the highlighted fields.", fieldErrors };
  const id = text(fd, "id");
  const body = {
    billOfMaterialsId: req(fd, "billOfMaterialsId"),
    productId: null,
    plannedQuantity: Number(req(fd, "plannedQuantity")),
    rawMaterialWarehouseId: req(fd, "rawMaterialWarehouseId"),
    wipWarehouseId: req(fd, "wipWarehouseId"),
    finishedGoodsWarehouseId: req(fd, "finishedGoodsWarehouseId"),
    salesOrderId: text(fd, "salesOrderId"),
    startDate: text(fd, "startDate"),
    dueDate: text(fd, "dueDate"),
    notes: text(fd, "notes"),
  };
  return run(
    () =>
      id
        ? erpFetch<ProductionOrder>(`/api/manufacturing/orders/${encodeURIComponent(id)}`, { method: "PUT", body })
        : erpFetch<ProductionOrder>("/api/manufacturing/orders", { method: "POST", body }),
    "Production order saved.",
    (order) => `/manufacturing/orders/${order.id}`,
  );
}

export async function releaseProduction(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/manufacturing/orders/${enc(fd)}/release`, { method: "POST" }), "Released to the factory floor.");
}

export async function cancelProduction(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/manufacturing/orders/${enc(fd)}/cancel`, { method: "POST" }), "Production order cancelled.");
}

export async function issueMaterial(_p: FormState, fd: FormData): Promise<FormState> {
  const lines = materialLines(fd);
  if (!lines.length) return { message: "Enter a quantity to issue on at least one line." };
  return run(
    () =>
      erpFetch(`/api/manufacturing/orders/${enc(fd)}/issue`, {
        method: "POST",
        body: { entryDate: text(fd, "entryDate"), note: text(fd, "note"), lines },
      }),
    "Material issued to the factory floor.",
  );
}

export async function returnMaterial(_p: FormState, fd: FormData): Promise<FormState> {
  const lines = materialLines(fd);
  if (!lines.length) return { message: "Enter a quantity to return on at least one line." };
  return run(
    () =>
      erpFetch(`/api/manufacturing/orders/${enc(fd)}/return`, {
        method: "POST",
        body: { entryDate: text(fd, "entryDate"), note: text(fd, "note"), lines },
      }),
    "Unused material returned to the store.",
  );
}

export async function recordOutput(_p: FormState, fd: FormData): Promise<FormState> {
  return run(
    () =>
      erpFetch(`/api/manufacturing/orders/${enc(fd)}/output`, {
        method: "POST",
        body: { quantity: Number(req(fd, "quantity")), entryDate: text(fd, "entryDate"), note: text(fd, "note") },
      }),
    "Finished goods received.",
  );
}

export async function completeProduction(_p: FormState, fd: FormData): Promise<FormState> {
  return run(
    () =>
      erpFetch(`/api/manufacturing/orders/${enc(fd)}/complete`, {
        method: "POST",
        body: { entryDate: text(fd, "entryDate"), note: text(fd, "note") },
      }),
    "Production order completed.",
  );
}
