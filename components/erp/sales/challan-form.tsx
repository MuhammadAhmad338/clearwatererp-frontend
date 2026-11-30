"use client";

import Link from "next/link";
import { useState } from "react";
import { saveChallan } from "@/app/actions/sales";
import { XIcon } from "@/components/icons";
import { ActionForm } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Field, SelectField, TextareaField } from "@/components/ui/form";
import { formatQty } from "@/lib/format";
import type { ProductOption, WarehouseDto } from "@/lib/types";
import { SELLABLE_KINDS } from "@/lib/product-kind";
import { ProductPicker } from "../product-picker";
import { CustomerSelect } from "./customer-select";
import type { CustomerOption } from "./sales-document-form";

export type InitialChallanLine = {
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  quantity: number;
  salesOrderLineId?: string | null;
  /** Still pending delivery on the order line (shown as a hint). */
  pending?: number;
};

type Line = {
  key: number;
  product: ProductOption | null;
  pendingText: string;
  quantity: string;
  salesOrderLineId: string | null;
  pending: number | null;
};

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm tabular-nums shadow-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

let nextKey = 1;
const blankLine = (): Line => ({ key: nextKey++, product: null, pendingText: "", quantity: "", salesOrderLineId: null, pending: null });

/**
 * Create/edit a delivery challan (gate pass). No prices: it only records goods leaving.
 * Lines from a sales order keep their order line, so the order's pending quantity goes down.
 */
export function ChallanForm({
  customers,
  warehouses,
  id,
  initial,
  canPost = false,
  postDisabledReason,
  disabledReason,
}: {
  customers: CustomerOption[];
  warehouses: WarehouseDto[];
  id?: string;
  initial?: {
    customerId?: string;
    warehouseId?: string;
    salesOrderId?: string | null;
    salesOrderNumber?: string | null;
    challanDate?: string;
    vehicleNumber?: string | null;
    driverName?: string | null;
    deliveryAddress?: string | null;
    notes?: string | null;
    lines?: InitialChallanLine[];
  };
  canPost?: boolean;
  postDisabledReason?: string;
  disabledReason?: string;
}) {
  const [lines, setLines] = useState<Line[]>(() =>
    initial?.lines?.length
      ? initial.lines.map((l) => ({
          key: nextKey++,
          pendingText: "",
          product: { id: l.productId, sku: l.sku, name: l.productName, unitSymbol: l.unit, onHand: Number.NaN, type: "Stock", costPrice: 0 },
          quantity: String(l.quantity),
          salesOrderLineId: l.salesOrderLineId ?? null,
          pending: l.pending ?? null,
        }))
      : [blankLine()],
  );
  const [customerId, setCustomerId] = useState(initial?.customerId ?? "");
  const [showLineErrors, setShowLineErrors] = useState(false);
  const fromOrder = !!initial?.salesOrderId;
  const active = warehouses.filter((w) => w.isActive || w.id === initial?.warehouseId);
  const defaultWh = initial?.warehouseId ?? (active.find((w) => w.isDefault) ?? active[0])?.id;
  const customer = customers.find((c) => c.id === customerId);

  const update = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const unfinished = (l: Line) => !l.product && !!(l.pendingText.trim() || l.quantity);
  const validate = () => {
    if (!customerId) {
      setShowLineErrors(true);
      return "Choose a customer.";
    }
    const i = lines.findIndex(unfinished);
    if (i >= 0) {
      setShowLineErrors(true);
      return `Line ${i + 1}: choose a product from the list.`;
    }
    const over = lines.findIndex((l) => l.pending !== null && Number(l.quantity) > l.pending);
    if (over >= 0) return `Line ${over + 1}: only ${formatQty(lines[over].pending!)} is still pending on the order.`;
    if (!lines.some((l) => l.product)) return "Add at least one item.";
    return null;
  };
  const payload = lines
    .filter((l) => l.product)
    .map((l) => ({ productId: l.product!.id, quantity: l.quantity, salesOrderLineId: l.salesOrderLineId }));

  if (customers.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        Add a customer first. <Link href="/customers/new" className="font-semibold text-brand-600">New customer</Link>
      </p>
    );
  }

  return (
    <ActionForm
      action={saveChallan}
      submitLabel={canPost ? "Save & dispatch" : "Save draft"}
      pendingLabel="Saving…"
      submitField={canPost ? { name: "post", value: "true" } : undefined}
      secondarySubmit={canPost ? { label: "Save draft", name: "post", value: "false" } : undefined}
      disabled={!!disabledReason}
      validate={validate}
      className="space-y-6"
    >
      {disabledReason && <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{disabledReason}</p>}
      {id && <input type="hidden" name="id" value={id} />}
      {initial?.salesOrderId && <input type="hidden" name="salesOrderId" value={initial.salesOrderId} />}
      <input type="hidden" name="lines" value={JSON.stringify(payload)} />

      {initial?.salesOrderNumber && (
        <p className="rounded-lg bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
          Dispatching against sales order <span className="font-semibold">{initial.salesOrderNumber}</span>. Lower the quantities for a
          partial delivery (e.g. 25 of 100); the rest stays pending on the order.
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="customerId" className="mb-1.5 block text-sm font-medium text-slate-700">
            Customer
          </label>
          <CustomerSelect customers={customers} value={customerId} onChange={setCustomerId} missing={showLineErrors && !customerId} disabled={fromOrder} />
        </div>
        <SelectField
          label="Dispatch from"
          name="warehouseId"
          defaultValue={defaultWh}
          options={active.map((w) => ({ value: w.id, label: `${w.code} · ${w.name}` }))}
          className="sm:col-span-2"
          required
        />
        <Field label="Challan date" name="challanDate" type="date" defaultValue={initial?.challanDate} hint="Defaults to today." />
        <Field label="Vehicle no." name="vehicleNumber" defaultValue={initial?.vehicleNumber ?? ""} maxLength={30} placeholder="e.g. LHR-1234" />
        <Field label="Driver" name="driverName" defaultValue={initial?.driverName ?? ""} maxLength={100} className="sm:col-span-2" />
        <Field
          label="Deliver to"
          name="deliveryAddress"
          defaultValue={initial?.deliveryAddress ?? ""}
          maxLength={500}
          placeholder={customer?.address ?? "Defaults to the customer's address"}
          className="sm:col-span-4"
        />
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-900">Goods</p>
        <p className="text-xs text-slate-500">Stock items only. They leave the warehouse when the challan is posted; an invoice bills them later.</p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="pb-2 font-semibold">Product</th>
                <th className="w-32 pb-2 pl-2 font-semibold">Qty</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => {
                const over = line.pending !== null && line.quantity !== "" && Number(line.quantity) > line.pending;
                return (
                  <tr key={line.key} className="align-top">
                    <td className="py-1.5">
                      <ProductPicker
                      prefer={SELLABLE_KINDS}
                      preferLabel="products"
                        invalid={showLineErrors && unfinished(line)}
                        onTextChange={(pendingText) => update(line.key, { pendingText })}
                        value={line.product}
                        onChange={(product) => {
                          const same = product?.id === line.product?.id;
                          update(line.key, {
                            product,
                            salesOrderLineId: same ? line.salesOrderLineId : null,
                            pending: same ? line.pending : null,
                          });
                        }}
                      />
                    </td>
                    <td className="py-1.5 pl-2">
                      <input
                        aria-label={`Line ${i + 1} quantity`}
                        type="number"
                        min="0"
                        step="any"
                        value={line.quantity}
                        placeholder={line.product?.unitSymbol ?? ""}
                        onChange={(e) => update(line.key, { quantity: e.target.value })}
                        className={`${inputClass} ${over ? "border-red-400" : ""}`}
                      />
                      {line.pending !== null && (
                        <p className={`mt-1 text-xs ${over ? "text-red-600" : "text-slate-500"}`}>
                          {formatQty(line.pending)} pending on order
                        </p>
                      )}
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
                );
              })}
            </tbody>
          </table>
        </div>
        {!fromOrder && (
          <button type="button" onClick={() => setLines((ls) => [...ls, blankLine()])} className={`${buttonClass("ghost", "sm")} mt-2`}>
            + Add item
          </button>
        )}
      </div>

      <TextareaField label="Notes" name="notes" defaultValue={initial?.notes ?? ""} rows={2} maxLength={2000} />
      {!canPost && postDisabledReason && <p className="text-right text-xs text-slate-500">{postDisabledReason}</p>}
    </ActionForm>
  );
}
