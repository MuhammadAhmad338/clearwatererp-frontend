"use client";

import Link from "next/link";
import { useState } from "react";
import { saveSalesInvoice, saveSalesOrder } from "@/app/actions/sales";
import { XIcon } from "@/components/icons";
import { ActionForm } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Field, SelectField, TextareaField } from "@/components/ui/form";
import { Badge } from "@/components/ui/page";
import { formatMoney } from "@/lib/format";
import { documentTotals, lineAmounts } from "@/lib/purchase-math";
import { invoiceDeductions } from "@/lib/sales-math";
import type { ProductOption, ProductType, WarehouseDto } from "@/lib/types";
import { SELLABLE_KINDS } from "@/lib/product-kind";
import { ProductPicker } from "../product-picker";
import { CustomerSelect } from "./customer-select";

export type CustomerOption = {
  id: string;
  code: string;
  name: string;
  paymentTermsDays: number;
  balance: number;
  creditLimit: number | null;
  address: string | null;
};

/** A line as the editor starts with it (new, or from an existing order/invoice). */
export type InitialSalesLine = {
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  productType?: ProductType;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxPercent: number;
  salesOrderLineId?: string | null;
  deliveryChallanLineId?: string | null;
  /** Shown on lines billing a challan, e.g. "DC-00001". */
  challanNumber?: string | null;
};

type Line = {
  key: number;
  product: ProductOption | null;
  pendingText: string;
  quantity: string;
  unitPrice: string;
  discountPercent: string;
  taxPercent: string;
  salesOrderLineId: string | null;
  deliveryChallanLineId: string | null;
  challanNumber: string | null;
};

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm tabular-nums shadow-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

let nextKey = 1;
const blankLine = (): Line => ({
  key: nextKey++,
  product: null,
  pendingText: "",
  quantity: "",
  unitPrice: "",
  discountPercent: "",
  taxPercent: "",
  salesOrderLineId: null,
  deliveryChallanLineId: null,
  challanNumber: null,
});

function fromInitial(l: InitialSalesLine): Line {
  return {
    key: nextKey++,
    pendingText: "",
    product: {
      id: l.productId,
      sku: l.sku,
      name: l.productName,
      unitSymbol: l.unit,
      onHand: Number.NaN,
      type: l.productType ?? "Stock",
      costPrice: 0,
      salePrice: l.unitPrice,
    },
    quantity: String(l.quantity),
    unitPrice: String(l.unitPrice),
    discountPercent: l.discountPercent ? String(l.discountPercent) : "",
    taxPercent: l.taxPercent ? String(l.taxPercent) : "",
    salesOrderLineId: l.salesOrderLineId ?? null,
    deliveryChallanLineId: l.deliveryChallanLineId ?? null,
    challanNumber: l.challanNumber ?? null,
  };
}

const asCost = (l: Line) => ({ quantity: l.quantity, unitCost: l.unitPrice, discountPercent: l.discountPercent, taxPercent: l.taxPercent });

/**
 * Create/edit a sales order (mode "order") or invoice (mode "invoice").
 * Lines are sent as JSON in a hidden "lines" field. Invoice lines that bill a challan or an
 * order line keep that link; changing the product drops it.
 */
export function SalesDocumentForm({
  mode,
  customers,
  warehouses,
  id,
  initial,
  canPost = false,
  postDisabledReason,
  disabledReason,
}: {
  mode: "order" | "invoice";
  customers: CustomerOption[];
  warehouses: WarehouseDto[];
  id?: string;
  initial?: {
    customerId?: string;
    warehouseId?: string;
    salesOrderId?: string | null;
    salesOrderNumber?: string | null;
    date?: string;
    secondDate?: string | null;
    customerReference?: string | null;
    withholdingTaxPercent?: number;
    retentionPercent?: number;
    retentionDueDate?: string | null;
    notes?: string | null;
    lines?: InitialSalesLine[];
  };
  canPost?: boolean;
  postDisabledReason?: string;
  disabledReason?: string;
}) {
  const [lines, setLines] = useState<Line[]>(() => (initial?.lines?.length ? initial.lines.map(fromInitial) : [blankLine()]));
  const [customerId, setCustomerId] = useState(initial?.customerId ?? "");
  const [wht, setWht] = useState(initial?.withholdingTaxPercent ? String(initial.withholdingTaxPercent) : "");
  const [retention, setRetention] = useState(initial?.retentionPercent ? String(initial.retentionPercent) : "");
  const [showLineErrors, setShowLineErrors] = useState(false);
  const isInvoice = mode === "invoice";
  const fromOrder = !!initial?.salesOrderId;
  const active = warehouses.filter((w) => w.isActive || w.id === initial?.warehouseId);
  const defaultWh = initial?.warehouseId ?? (active.find((w) => w.isDefault) ?? active[0])?.id;
  const customer = customers.find((c) => c.id === customerId);

  const update = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const unfinished = (l: Line) => !l.product && !!(l.pendingText.trim() || l.quantity || l.unitPrice || l.discountPercent || l.taxPercent);
  const validate = () => {
    if (!customerId) {
      setShowLineErrors(true);
      return "Choose a customer.";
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
  const totals = documentTotals(chosen.map(asCost));
  const deductions = invoiceDeductions(totals, wht, retention);
  const payload = chosen.map((l) => ({
    productId: l.product!.id,
    quantity: l.quantity,
    unitPrice: l.unitPrice,
    discountPercent: l.discountPercent,
    taxPercent: l.taxPercent,
    salesOrderLineId: l.salesOrderLineId,
    deliveryChallanLineId: l.deliveryChallanLineId,
  }));
  // Credit limit preview: what they'd owe after this invoice (total less the tax they withhold).
  const afterInvoice = customer ? customer.balance + totals.total - deductions.withholdingTax : 0;
  const overLimit = isInvoice && customer?.creditLimit != null && afterInvoice > customer.creditLimit;

  if (customers.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        Add a customer first. <Link href="/customers/new" className="font-semibold text-brand-600">New customer</Link>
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
      action={isInvoice ? saveSalesInvoice : saveSalesOrder}
      submitLabel={isInvoice ? (canPost ? "Save & post" : "Save draft") : id ? "Save order" : "Create order"}
      pendingLabel="Saving…"
      submitField={isInvoice && canPost ? { name: "post", value: "true" } : undefined}
      secondarySubmit={isInvoice && canPost ? { label: "Save draft", name: "post", value: "false" } : undefined}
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
          Invoicing against sales order <span className="font-semibold">{initial.salesOrderNumber}</span>.
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="customerId" className="mb-1.5 block text-sm font-medium text-slate-700">
            Customer
          </label>
          <CustomerSelect
            customers={customers}
            value={customerId}
            onChange={setCustomerId}
            missing={showLineErrors && !customerId}
            disabled={fromOrder}
          />
          {customer && (
            <p className={`mt-1.5 text-xs ${overLimit ? "text-red-600" : "text-slate-500"}`}>
              Owes {formatMoney(customer.balance)}
              {customer.creditLimit != null && <> · Credit limit {formatMoney(customer.creditLimit)}</>}
              {overLimit && <> · This invoice takes them to {formatMoney(afterInvoice)}, over the limit. Posting will be refused.</>}
            </p>
          )}
        </div>
        <SelectField
          label={isInvoice ? "Stock from" : "Dispatch from"}
          name="warehouseId"
          defaultValue={defaultWh}
          options={active.map((w) => ({ value: w.id, label: `${w.code} · ${w.name}` }))}
          className="sm:col-span-2"
          hint={isInvoice ? "For lines not already sent on a challan." : "Usually the finished goods godown."}
          required
        />
        <Field
          label={isInvoice ? "Invoice date" : "Order date"}
          name={isInvoice ? "invoiceDate" : "orderDate"}
          type="date"
          defaultValue={initial?.date}
          hint="Defaults to today."
        />
        <Field
          label={isInvoice ? "Due date" : "Delivery date"}
          name={isInvoice ? "dueDate" : "deliveryDate"}
          type="date"
          defaultValue={initial?.secondDate ?? ""}
          hint={
            isInvoice
              ? customer
                ? `Defaults to invoice date + ${customer.paymentTermsDays} day${customer.paymentTermsDays === 1 ? "" : "s"} (customer terms).`
                : "Defaults to the customer's payment terms."
              : "Optional"
          }
        />
        <Field
          label="Customer reference"
          name="customerReference"
          defaultValue={initial?.customerReference ?? ""}
          maxLength={100}
          placeholder="Their PO / tender no."
          className="sm:col-span-2"
        />
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-900">Items</p>
        <p className="text-xs text-slate-500">
          {isInvoice
            ? "Stock items not billed from a challan leave the warehouse when the invoice is posted. Services only add to the amount."
            : "Goods go out later on delivery challans (or an invoice that delivers directly)."}
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="pb-2 font-semibold">Product</th>
                <th className="w-24 pb-2 pl-2 font-semibold">Qty</th>
                <th className="w-28 pb-2 pl-2 font-semibold">Unit price</th>
                <th className="w-20 pb-2 pl-2 font-semibold">Disc %</th>
                <th className="w-20 pb-2 pl-2 font-semibold">GST %</th>
                <th className="w-28 pb-2 pl-2 text-right font-semibold">Total</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => (
                <tr key={line.key} className="align-top">
                  <td className="py-1.5">
                    <ProductPicker
                      prefer={SELLABLE_KINDS}
                      preferLabel="products"
                      includeServices
                      invalid={showLineErrors && unfinished(line)}
                      onTextChange={(pendingText) => update(line.key, { pendingText })}
                      value={line.product}
                      onChange={(product) => {
                        const same = product?.id === line.product?.id;
                        update(line.key, {
                          product,
                          // Prefill with the product's sale price.
                          unitPrice: product && !line.unitPrice ? String(product.salePrice ?? "") : line.unitPrice,
                          // A different product no longer matches the order / challan line.
                          salesOrderLineId: same ? line.salesOrderLineId : null,
                          deliveryChallanLineId: same ? line.deliveryChallanLineId : null,
                          challanNumber: same ? line.challanNumber : null,
                        });
                      }}
                    />
                    {line.challanNumber ? (
                      <span className="mt-1 inline-block">
                        <Badge tone="blue">Billing challan {line.challanNumber}</Badge>
                      </span>
                    ) : line.salesOrderLineId ? (
                      <span className="mt-1 inline-block">
                        <Badge tone="gray">Delivers order line</Badge>
                      </span>
                    ) : null}
                  </td>
                  {(["quantity", "unitPrice", "discountPercent", "taxPercent"] as const).map((field) => (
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
                    {line.product ? formatMoney(lineAmounts(asCost(line)).total) : "—"}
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

      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
        <p className="text-sm font-semibold text-slate-900">Government / Army contract deductions</p>
        <p className="text-xs text-slate-500">
          Leave at 0 for normal customers.{" "}
          {isInvoice ? "" : "Invoices made from this order copy these percentages."}
        </p>
        <div className="mt-3 grid gap-5 sm:grid-cols-3">
          <Field
            label="Withholding tax %"
            name="withholdingTaxPercent"
            type="number"
            min="0"
            max="100"
            step="any"
            value={wht}
            onChange={(e) => setWht(e.target.value)}
            placeholder="0"
            hint="Income tax deducted at source, on the amount before GST."
          />
          <Field
            label="Retention %"
            name="retentionPercent"
            type="number"
            min="0"
            max="100"
            step="any"
            value={retention}
            onChange={(e) => setRetention(e.target.value)}
            placeholder="0"
            hint="Security / retention money held back, on the total."
          />
          {isInvoice && (
            <Field
              label="Retention due"
              name="retentionDueDate"
              type="date"
              defaultValue={initial?.retentionDueDate ?? ""}
              disabled={!Number(retention)}
              hint="When the retention comes back (end of contract)."
            />
          )}
        </div>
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
            <dt className="text-slate-500">GST</dt>
            <dd className="tabular-nums">{formatMoney(totals.taxTotal)}</dd>
          </div>
          <div className="mt-1 flex justify-between border-t border-slate-200 pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatMoney(totals.total)}</dd>
          </div>
          {(deductions.withholdingTax > 0 || deductions.retention > 0) && (
            <>
              <div className="flex justify-between py-1">
                <dt className="text-slate-500">Withholding tax</dt>
                <dd className="tabular-nums">−{formatMoney(deductions.withholdingTax)}</dd>
              </div>
              <div className="flex justify-between py-1">
                <dt className="text-slate-500">Retention held</dt>
                <dd className="tabular-nums">−{formatMoney(deductions.retention)}</dd>
              </div>
              <div className="mt-1 flex justify-between border-t border-slate-200 pt-2 font-semibold text-brand-800">
                <dt>Net receivable now</dt>
                <dd className="tabular-nums">{formatMoney(deductions.netReceivable)}</dd>
              </div>
            </>
          )}
        </dl>
      </div>
      {isInvoice && !canPost && postDisabledReason && <p className="text-right text-xs text-slate-500">{postDisabledReason}</p>}
    </ActionForm>
  );
}
