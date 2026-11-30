"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { ApiError } from "@/lib/api";
import { erpFetch, isPartyKind, qs } from "@/lib/erp";
import type {
  CategoryDto,
  FormState,
  PagedResult,
  PartyDto,
  PartyKind,
  ProductDto,
  ProductKind,
  ProductOption,
  RoleDto,
  StockDocumentResult,
  UnitDto,
  UserDto,
  WarehouseDto,
} from "@/lib/types";

// ---------- helpers ----------

/** Trimmed text, or null when empty. */
function text(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
}
function req(fd: FormData, key: string): string {
  return text(fd, key) ?? "";
}
/** Number, or null when empty. NaN is sent as-is so the API reports it. */
function num(fd: FormData, key: string): number | null {
  const s = text(fd, key);
  return s === null ? null : Number(s.replace(/,/g, ""));
}
function bool(fd: FormData, key: string) {
  const v = fd.get(key);
  return v === "on" || v === "true" || v === "1";
}
function id(fd: FormData, key = "id") {
  return encodeURIComponent(req(fd, key));
}
function kindOf(fd: FormData): PartyKind {
  const kind = fd.get("kind");
  if (!isPartyKind(kind)) throw new Error("Invalid party kind");
  return kind;
}

/**
 * Required dropdowns, checked before calling the API so an empty id is never sent
 * (the API can't parse "" as an id and would answer with a technical error).
 */
function requireChoices(fd: FormData, fields: Record<string, string>): FormState | null {
  const fieldErrors: Record<string, string[]> = {};
  for (const [key, message] of Object.entries(fields)) if (!text(fd, key)) fieldErrors[key] = [message];
  return Object.keys(fieldErrors).length ? { message: "Please fix the highlighted fields.", fieldErrors } : null;
}

/**
 * Runs an API call for a form: refreshes the page data on success, turns API errors into
 * form errors, and lets redirects (session expired, password change) through.
 */
async function run(call: () => Promise<unknown>, message: string): Promise<FormState> {
  try {
    await call();
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof ApiError) return { message: err.message, fieldErrors: err.fieldErrors };
    console.error(err);
    return { message: "Something went wrong. Please try again." };
  }
  refresh();
  return { success: true, message };
}

// ---------- Company ----------

export async function renameCompany(_p: FormState, fd: FormData) {
  return run(() => erpFetch("/api/tenant", { method: "PUT", body: { name: req(fd, "name") } }), "Company name saved.");
}

// ---------- Users ----------

export async function createUser(_p: FormState, fd: FormData) {
  const missing = requireChoices(fd, { roleId: "Choose a role." });
  if (missing) return missing;
  const body = { fullName: req(fd, "fullName"), email: req(fd, "email"), password: req(fd, "password"), roleId: req(fd, "roleId") };
  return run(() => erpFetch<UserDto>("/api/users", { method: "POST", body }), "User added. Share the password with them securely.");
}

export async function updateUser(_p: FormState, fd: FormData) {
  const missing = requireChoices(fd, { roleId: "Choose a role." });
  if (missing) return missing;
  const body = { fullName: req(fd, "fullName"), roleId: req(fd, "roleId"), isActive: bool(fd, "isActive") };
  return run(() => erpFetch<UserDto>(`/api/users/${id(fd)}`, { method: "PUT", body }), "User saved.");
}

// ---------- Roles ----------

export async function saveRole(_p: FormState, fd: FormData): Promise<FormState> {
  const roleId = text(fd, "id");
  const body = {
    name: req(fd, "name"),
    description: text(fd, "description"),
    permissions: fd.getAll("permissions").map(String),
  };
  let created: RoleDto | undefined;
  const result = await run(async () => {
    created = roleId
      ? await erpFetch<RoleDto>(`/api/roles/${encodeURIComponent(roleId)}`, { method: "PUT", body })
      : await erpFetch<RoleDto>("/api/roles", { method: "POST", body });
  }, "Role saved.");
  if (result?.success && !roleId && created) redirect(`/roles/${created.id}`);
  return result;
}

export async function deleteRole(_p: FormState, fd: FormData): Promise<FormState> {
  const result = await run(() => erpFetch(`/api/roles/${id(fd)}`, { method: "DELETE" }), "Role deleted.");
  if (result?.success) redirect("/roles");
  return result;
}

// ---------- Categories & units ----------

export async function saveCategory(_p: FormState, fd: FormData) {
  const catId = text(fd, "id");
  const body = { name: req(fd, "name"), description: text(fd, "description") };
  return run(
    () =>
      catId
        ? erpFetch<CategoryDto>(`/api/categories/${encodeURIComponent(catId)}`, { method: "PUT", body })
        : erpFetch<CategoryDto>("/api/categories", { method: "POST", body }),
    catId ? "Category saved." : "Category added.",
  );
}

export async function deleteCategory(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/categories/${id(fd)}`, { method: "DELETE" }), "Category deleted.");
}

export async function saveUnit(_p: FormState, fd: FormData) {
  const unitId = text(fd, "id");
  const body = { name: req(fd, "name"), symbol: req(fd, "symbol"), allowsDecimals: bool(fd, "allowsDecimals") };
  return run(
    () =>
      unitId
        ? erpFetch<UnitDto>(`/api/units/${encodeURIComponent(unitId)}`, { method: "PUT", body })
        : erpFetch<UnitDto>("/api/units", { method: "POST", body }),
    unitId ? "Unit saved." : "Unit added.",
  );
}

export async function deleteUnit(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/units/${id(fd)}`, { method: "DELETE" }), "Unit deleted.");
}

// ---------- Warehouses ----------

export async function saveWarehouse(_p: FormState, fd: FormData) {
  const whId = text(fd, "id");
  const body = {
    code: req(fd, "code"),
    name: req(fd, "name"),
    address: text(fd, "address"),
    isDefault: bool(fd, "isDefault"),
    isActive: whId ? bool(fd, "isActive") : true,
  };
  return run(
    () =>
      whId
        ? erpFetch<WarehouseDto>(`/api/warehouses/${encodeURIComponent(whId)}`, { method: "PUT", body })
        : erpFetch<WarehouseDto>("/api/warehouses", { method: "POST", body }),
    whId ? "Warehouse saved." : "Warehouse added.",
  );
}

export async function deleteWarehouse(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/warehouses/${id(fd)}`, { method: "DELETE" }), "Warehouse deleted.");
}

// ---------- Products ----------

export async function saveProduct(_p: FormState, fd: FormData): Promise<FormState> {
  const missing = requireChoices(fd, { unitId: "Choose a unit." });
  if (missing) return missing;
  const productId = text(fd, "id");
  const body = {
    sku: req(fd, "sku"),
    barcode: text(fd, "barcode"),
    name: req(fd, "name"),
    description: text(fd, "description"),
    type: req(fd, "type") || "Stock",
    kind: text(fd, "kind"),
    categoryId: text(fd, "categoryId"),
    unitId: req(fd, "unitId"),
    costPrice: num(fd, "costPrice") ?? 0,
    salePrice: num(fd, "salePrice") ?? 0,
    reorderLevel: num(fd, "reorderLevel") ?? 0,
    isActive: productId ? bool(fd, "isActive") : true,
  };
  let saved: ProductDto | undefined;
  const result = await run(async () => {
    saved = productId
      ? await erpFetch<ProductDto>(`/api/products/${encodeURIComponent(productId)}`, { method: "PUT", body })
      : await erpFetch<ProductDto>("/api/products", { method: "POST", body });
  }, "Product saved.");
  if (result?.success && !productId && saved) redirect(`/products/${saved.id}`);
  return result;
}

export async function deleteProduct(_p: FormState, fd: FormData): Promise<FormState> {
  const result = await run(() => erpFetch(`/api/products/${id(fd)}`, { method: "DELETE" }), "Product deleted.");
  if (result?.success) redirect("/products");
  return result;
}

/** Barcode scanner / SKU lookup: opens the product, or says it wasn't found. */
export async function findProductByCode(_p: FormState, fd: FormData): Promise<FormState> {
  const code = req(fd, "code");
  if (!code) return { fieldErrors: { code: ["Scan or type a barcode or SKU."] } };
  let product: ProductDto;
  try {
    product = await erpFetch<ProductDto>(`/api/products/by-code/${encodeURIComponent(code)}`);
  } catch (err) {
    unstable_rethrow(err);
    // Not an exact barcode/SKU (e.g. part of a name like "bat"): show normal search results instead.
    if (err instanceof ApiError && err.status === 404) redirect(`/products?search=${encodeURIComponent(code)}`);
    return { message: err instanceof ApiError ? err.message : "Lookup failed." };
  }
  redirect(`/products/${product.id}`);
}

/**
 * Product search for pickers: stock items only (stock forms), or services too (purchase lines, e.g. freight).
 * `kinds` narrows to those kinds (services are then left out, as the API does).
 */
export async function searchProductOptions(search: string, includeServices = false, kinds: ProductKind[] = []): Promise<ProductOption[]> {
  try {
    const term = search.trim();
    const items =
      kinds.length && includeServices
        ? // A kind filter drops services, but sales and purchase lines still need them (delivery, freight).
          await Promise.all([
            erpFetch<PagedResult<ProductDto>>(`/api/products${qs({ search: term, pageSize: 20, kind: kinds })}`),
            erpFetch<PagedResult<ProductDto>>(`/api/products${qs({ search: term, pageSize: 5, type: "Service" })}`),
          ]).then(([goods, services]) => [...goods.items, ...services.items])
        : (
            await erpFetch<PagedResult<ProductDto>>(
              `/api/products${qs({ search: term, pageSize: 20, type: includeServices ? undefined : "Stock", kind: kinds })}`,
            )
          ).items;
    return items.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      unitSymbol: p.unitSymbol,
      onHand: p.onHand,
      type: p.type,
      kind: p.kind,
      costPrice: p.costPrice,
      salePrice: p.salePrice,
    }));
  } catch (err) {
    unstable_rethrow(err);
    return [];
  }
}

// ---------- Stock ----------

type Line = { productId: string; quantity: string; unitCost?: string };

function parseLines(fd: FormData): Line[] {
  try {
    const lines = JSON.parse(req(fd, "lines") || "[]");
    return Array.isArray(lines) ? lines : [];
  } catch {
    return [];
  }
}

export async function postStockAdjustment(_p: FormState, fd: FormData): Promise<FormState> {
  const missing = requireChoices(fd, { warehouseId: "Choose a warehouse." });
  if (missing) return missing;
  const lines = parseLines(fd).filter((l) => l.productId);
  if (!lines.length) return { message: "Add at least one product." };
  const isOpening = bool(fd, "isOpeningStock");
  const body = {
    warehouseId: req(fd, "warehouseId"),
    isOpeningStock: isOpening,
    reason: req(fd, "reason"),
    lines: lines.map((l) => ({
      productId: l.productId,
      quantity: Number(l.quantity),
      unitCost: l.unitCost ? Number(l.unitCost) : null,
    })),
  };
  let result: StockDocumentResult | undefined;
  const state = await run(async () => {
    result = await erpFetch<StockDocumentResult>("/api/stock/adjustments", { method: "POST", body });
  }, "");
  if (state?.success && result) {
    return { success: true, message: `${isOpening ? "Opening stock" : "Adjustment"} posted: ${result.movements.length} stock movement(s) recorded.` };
  }
  return state;
}

export async function postStockTransfer(_p: FormState, fd: FormData): Promise<FormState> {
  const missing = requireChoices(fd, { fromWarehouseId: "Choose a warehouse.", toWarehouseId: "Choose a warehouse." });
  if (missing) return missing;
  const lines = parseLines(fd).filter((l) => l.productId);
  if (!lines.length) return { message: "Add at least one product." };
  const body = {
    fromWarehouseId: req(fd, "fromWarehouseId"),
    toWarehouseId: req(fd, "toWarehouseId"),
    note: text(fd, "note"),
    lines: lines.map((l) => ({ productId: l.productId, quantity: Number(l.quantity) })),
  };
  let result: StockDocumentResult | undefined;
  const state = await run(async () => {
    result = await erpFetch<StockDocumentResult>("/api/stock/transfers", { method: "POST", body });
  }, "");
  if (state?.success && result) {
    return { success: true, message: `Transfer posted: ${result.movements.length / 2} product line(s) moved.` };
  }
  return state;
}

// ---------- Customers & suppliers ----------

export async function saveParty(_p: FormState, fd: FormData): Promise<FormState> {
  const kind = kindOf(fd);
  const partyId = text(fd, "id");
  const details = {
    name: req(fd, "name"),
    contactPerson: text(fd, "contactPerson"),
    phone: text(fd, "phone"),
    email: text(fd, "email"),
    address: text(fd, "address"),
    taxNumber: text(fd, "taxNumber"),
    creditLimit: num(fd, "creditLimit"),
    paymentTermsDays: num(fd, "paymentTermsDays") ?? 0,
    notes: text(fd, "notes"),
  };
  let saved: PartyDto | undefined;
  const result = await run(async () => {
    saved = partyId
      ? await erpFetch<PartyDto>(`/api/${kind}/${encodeURIComponent(partyId)}`, {
          method: "PUT",
          body: { ...details, code: req(fd, "code"), isActive: bool(fd, "isActive") },
        })
      : await erpFetch<PartyDto>(`/api/${kind}`, {
          method: "POST",
          body: {
            ...details,
            code: text(fd, "code"),
            openingBalance: num(fd, "openingBalance") ?? 0,
            openingBalanceDate: text(fd, "openingBalanceDate"),
          },
        });
  }, "Saved.");
  if (result?.success && !partyId && saved) redirect(`/${kind}/${saved.id}`);
  return result;
}

export async function deleteParty(_p: FormState, fd: FormData): Promise<FormState> {
  const kind = kindOf(fd);
  const result = await run(() => erpFetch(`/api/${kind}/${id(fd)}`, { method: "DELETE" }), "Deleted.");
  if (result?.success) redirect(`/${kind}`);
  return result;
}

export async function recordPayment(_p: FormState, fd: FormData) {
  const kind = kindOf(fd);
  const body = {
    amount: num(fd, "amount"),
    method: req(fd, "method"),
    paymentDate: text(fd, "paymentDate"),
    reference: text(fd, "reference"),
    note: text(fd, "note"),
  };
  return run(
    () => erpFetch(`/api/${kind}/${id(fd)}/payments`, { method: "POST", body }),
    kind === "customers" ? "Payment received." : "Payment recorded.",
  );
}

export async function voidPayment(_p: FormState, fd: FormData) {
  const kind = kindOf(fd);
  return run(
    () =>
      erpFetch(`/api/${kind}/${id(fd)}/payments/${id(fd, "paymentId")}/void`, {
        method: "POST",
        body: { reason: req(fd, "reason") },
      }),
    "Payment voided.",
  );
}

export async function adjustBalance(_p: FormState, fd: FormData) {
  const kind = kindOf(fd);
  const amount = num(fd, "amount");
  const direction = req(fd, "direction");
  const body = {
    amount: amount === null ? null : direction === "decrease" ? -Math.abs(amount) : Math.abs(amount),
    entryDate: text(fd, "entryDate"),
    reason: req(fd, "reason"),
  };
  return run(() => erpFetch(`/api/${kind}/${id(fd)}/adjustments`, { method: "POST", body }), "Balance adjusted.");
}
