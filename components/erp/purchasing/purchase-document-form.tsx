"use client";

import Link from "next/link";
import { use, useState } from "react";
import { savePurchaseBill, savePurchaseOrder } from "@/app/actions/purchasing";
import { XIcon } from "@/components/icons";
import { ActionForm } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Field, FormErrorsContext, SelectField, TextareaField } from "@/components/ui/form";
import { formatMoney } from "@/lib/format";
import { documentTotals, lineAmounts } from "@/lib/purchase-math";
import type { ProductOption, ProductType, WarehouseDto } from "@/lib/types";
import { PURCHASED_KINDS } from "@/lib/product-kind";
import { ProductPicker } from "../product-picker";

export type SupplierOption = { id: string; code: string; name: string; paymentTermsDays: number };

/** A line as the editor starts with it (new, or from an existing order/bill). */
export type InitialLine = {
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  productType?: ProductType;
  quantity: number;
  unitCost: number;
  discountPercent: number;
  taxPercent: number;
  purchaseOrderLineId?: string | null;
};

type Line = {
  key: number;
  product: ProductOption | null;
  /** Text typed in the product box but not picked from the list. */
  pendingText: string;
  quantity: string;
  unitCost: string;
  discountPercent: string;
  taxPercent: string;
  purchaseOrderLineId: string | null;
};

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm tabular-nums shadow-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

let nextKey = 1;
const blankLine = (): Line => ({
  key: nextKey++,
  product: null,
  pendingText: "",
  quantity: "",
  unitCost: "",
  discountPercent: "",
  taxPercent: "",
  purchaseOrderLineId: null,
});

function fromInitial(l: InitialLine): Line {
  return {
    key: nextKey++,
    pendingText: "",
    product: {
      id: l.productId,
      sku: l.sku,
      name: l.productName,
      unitSymbol: l.unit,
      // Unknown here; the picker hides "on hand" when it isn't a finite number.
      onHand: Number.NaN,
      type: l.productType ?? "Stock",
      costPrice: l.unitCost,
    },
    quantity: String(l.quantity),
    unitCost: String(l.unitCost),
    discountPercent: l.discountPercent ? String(l.discountPercent) : "",
    taxPercent: l.taxPercent ? String(l.taxPercent) : "",
    purchaseOrderLineId: l.purchaseOrderLineId ?? null,
  };
}

/**
 * Create/edit a purchase order (mode "order") or bill (mode "bill").
 * Lines are sent as JSON in a hidden "lines" field; totals preview uses the API's rounding.
 */
export function PurchaseDocumentForm({
  mode,
  suppliers,
  warehouses,
  id,
  initial,
  canPost = false,
  postDisabledReason,
  disabledReason,
}: {
  mode: "order" | "bill";
  suppliers: SupplierOption[];
  warehouses: WarehouseDto[];
  /** Set when editing a draft. */
  id?: string;
  initial?: {
    supplierId?: string;
    warehouseId?: string;
    purchaseOrderId?: string | null;
    purchaseOrderNumber?: string | null;
    date?: string;
    secondDate?: string | null;
    supplierInvoiceNumber?: string | null;
    notes?: string | null;
    lines?: InitialLine[];
  };
  /** Bill only: whether "Save & post" is available. */
  canPost?: boolean;
  postDisabledReason?: string;
  disabledReason?: string;
}) {
  const [lines, setLines] = useState<Line[]>(() => (initial?.lines?.length ? initial.lines.map(fromInitial) : [blankLine()]));
  const [supplierId, setSupplierId] = useState(initial?.supplierId ?? "");
  // Highlight unfinished lines only after a submit attempt.
  const [showLineErrors, setShowLineErrors] = useState(false);
  const isBill = mode === "bill";
  const active = warehouses.filter((w) => w.isActive || w.id === initial?.warehouseId);
  const defaultWh = initial?.warehouseId ?? (active.find((w) => w.isDefault) ?? active[0])?.id;
  const supplier = suppliers.find((s) => s.id === supplierId);

  const update = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  // A line the user started (typed a name or numbers) without picking a product.
  const unfinished = (l: Line) => !l.product && !!(l.pendingText.trim() || l.quantity || l.unitCost || l.discountPercent || l.taxPercent);
  const validate = () => {
    if (!supplierId) {
      setShowLineErrors(true);
      return "Choose a supplier.";
    }
    const i = lines.findIndex(unfinished);
    if (i >= 0) {
      setShowLineErrors(true);
      const typed = lines[i].pendingText.trim();
      return `Line ${i + 1}: choose a product from the list${typed ? ` (“${typed}” was typed but not selected)` : ""}.`;
    }
    if (!lines.some((l) => l.product)) return "Add at least one product.";
    return null;
  };
  const chosen = lines.filter((l) => l.product);
  const totals = documentTotals(chosen);
  const payload = chosen.map((l) => ({
    productId: l.product!.id,
    quantity: l.quantity,
    unitCost: l.unitCost,
    discountPercent: l.discountPercent,
    taxPercent: l.taxPercent,
    purchaseOrderLineId: l.purchaseOrderLineId,
  }));

  if (suppliers.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        Add a supplier first. <Link href="/suppliers/new" className="font-semibold text-brand-600">New supplier</Link>
      </p>
    );
  }
  if (active.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        Add a warehouse first. <Link href="/warehouses" className="font-semibold text-brand-600">Go to warehouses</Link>
      </p>
    );
  }

  return (
    <ActionForm
      action={isBill ? savePurchaseBill : savePurchaseOrder}
      submitLabel={isBill ? (canPost ? "Save & post" : "Save draft") : id ? "Save order" : "Create order"}
      pendingLabel="Saving…"
      submitField={isBill && canPost ? { name: "post", value: "true" } : undefined}
      secondarySubmit={isBill && canPost ? { label: "Save draft", name: "post", value: "false" } : undefined}
      disabled={!!disabledReason}
      validate={validate}
      className="space-y-6"
    >
      {disabledReason && <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{disabledReason}</p>}
      {id && <input type="hidden" name="id" value={id} />}
      {initial?.purchaseOrderId && <input type="hidden" name="purchaseOrderId" value={initial.purchaseOrderId} />}
      <input type="hidden" name="lines" value={JSON.stringify(payload)} />

      {initial?.purchaseOrderNumber && (
        <p className="rounded-lg bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
          Receiving against purchase order <span className="font-semibold">{initial.purchaseOrderNumber}</span>.
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="supplierId" className="mb-1.5 block text-sm font-medium text-slate-700">
            Supplier
          </label>
          <SupplierSelect
            suppliers={suppliers}
            value={supplierId}
            onChange={setSupplierId}
            missing={showLineErrors && !supplierId}
          />
        </div>
        <SelectField
          label={isBill ? "Receive into" : "Deliver to"}
          name="warehouseId"
          defaultValue={defaultWh}
          options={active.map((w) => ({ value: w.id, label: `${w.code} · ${w.name}` }))}
          className="sm:col-span-2"
          required
        />
        <Field
          label={isBill ? "Bill date" : "Order date"}
          name={isBill ? "billDate" : "orderDate"}
          type="date"
          defaultValue={initial?.date}
          hint="Defaults to today."
        />
        <Field
          label={isBill ? "Due date" : "Expected delivery"}
          name={isBill ? "dueDate" : "expectedDate"}
          type="date"
          defaultValue={initial?.secondDate ?? ""}
          hint={
            isBill
              ? supplier
                ? `Defaults to bill date + ${supplier.paymentTermsDays} day${supplier.paymentTermsDays === 1 ? "" : "s"} (supplier terms).`
                : "Defaults to the supplier's payment terms."
              : "Optional"
          }
        />
        {isBill && (
          <Field
            label="Supplier invoice no."
            name="supplierInvoiceNumber"
            defaultValue={initial?.supplierInvoiceNumber ?? ""}
            maxLength={50}
            placeholder="On their invoice"
            className="sm:col-span-2"
          />
        )}
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-900">Items</p>
        <p className="text-xs text-slate-500">
          Stock items {isBill ? "come into the warehouse when the bill is posted" : "are received later with a bill"}. Services
          (e.g. freight) only add to the amount.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="pb-2 font-semibold">Product</th>
                <th className="w-24 pb-2 pl-2 font-semibold">Qty</th>
                <th className="w-28 pb-2 pl-2 font-semibold">Unit cost</th>
                <th className="w-20 pb-2 pl-2 font-semibold">Disc %</th>
                <th className="w-20 pb-2 pl-2 font-semibold">Tax %</th>
                <th className="w-28 pb-2 pl-2 text-right font-semibold">Total</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => (
                <tr key={line.key} className="align-top">
                  <td className="py-1.5">
                    <ProductPicker
                      prefer={PURCHASED_KINDS}
                      preferLabel="raw materials & trading goods"
                      includeServices
                      invalid={showLineErrors && unfinished(line)}
                      onTextChange={(pendingText) => update(line.key, { pendingText })}
                      value={line.product}
                      onChange={(product) =>
                        update(line.key, {
                          product,
                          // Prefill the cost with the product's current (average) cost.
                          unitCost: product && !line.unitCost ? String(product.costPrice ?? "") : line.unitCost,
                          // A different product no longer matches the order line.
                          purchaseOrderLineId: product?.id === line.product?.id ? line.purchaseOrderLineId : null,
                        })
                      }
                    />
                  </td>
                  {(["quantity", "unitCost", "discountPercent", "taxPercent"] as const).map((field) => (
                    <td key={field} className="py-1.5 pl-2">
                      <input
                        aria-label={`Line ${i + 1} ${field}`}
                        type="number"
                        min="0"
                        max={field.endsWith("Percent") ? 100 : undefined}
                        step="any"
                        value={line[field]}
                        placeholder={field === "quantity" ? (line.product?.unitSymbol ?? "") : field.endsWith("Percent") ? "0" : ""}
                        onChange={(e) => update(line.key, { [field]: e.target.value })}
                        className={inputClass}
                      />
                    </td>
                  ))}
                  <td className="py-1.5 pl-2 pt-3.5 text-right font-medium tabular-nums">
                    {line.product ? formatMoney(lineAmounts(line).total) : "—"}
                  </td>
                  <td className="py-1.5 pl-1">
                    <button
                      type="button"
                      onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((l) => l.key !== line.key) : [blankLine()]))}
                      className="rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                      aria-label={`Remove line ${i + 1}`}
                    >
                      <XIcon className="size-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="button" onClick={() => setLines((ls) => [...ls, blankLine()])} className={`${buttonClass("ghost", "sm")} mt-2`}>
          + Add item
        </button>
      </div>

      <div className="flex flex-col gap-6 border-t border-slate-100 pt-6 sm:flex-row sm:items-start">
        <TextareaField label="Notes" name="notes" defaultValue={initial?.notes ?? ""} rows={3} maxLength={2000} className="flex-1" />
        <dl className="w-full max-w-xs text-sm sm:ml-auto">
          <div className="flex justify-between py-1">
            <dt className="text-slate-500">Subtotal</dt>
            <dd className="tabular-nums">{formatMoney(totals.subTotal)}</dd>
          </div>
          <div className="flex justify-between py-1">
            <dt className="text-slate-500">Discount</dt>
            <dd className="tabular-nums">−{formatMoney(totals.discountTotal)}</dd>
          </div>
          <div className="flex justify-between py-1">
            <dt className="text-slate-500">Tax</dt>
            <dd className="tabular-nums">{formatMoney(totals.taxTotal)}</dd>
          </div>
          <div className="mt-1 flex justify-between border-t border-slate-200 pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatMoney(totals.total)}</dd>
          </div>
        </dl>
      </div>
      {isBill && !canPost && postDisabledReason && <p className="text-right text-xs text-slate-500">{postDisabledReason}</p>}
    </ActionForm>
  );
}

/** Supplier dropdown that shows its own error (from the server, or when left empty on submit). */
function SupplierSelect({
  suppliers,
  value,
  onChange,
  missing,
}: {
  suppliers: SupplierOption[];
  value: string;
  onChange: (id: string) => void;
  missing: boolean;
}) {
  const serverError = use(FormErrorsContext)?.supplierId?.[0];
  const error = missing ? "Choose a supplier." : value ? undefined : serverError;
  return (
    <>
      <select
        id="supplierId"
        name="supplierId"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        className={`${inputClass} ${error ? "border-red-400 focus:border-red-500 focus:ring-red-500/15" : ""}`}
        required
      >
        <option value="">Choose a supplier…</option>
        {suppliers.map((s) => (
          <option key={s.id} value={s.id}>
            {s.code} · {s.name}
          </option>
        ))}
      </select>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </>
  );
}
