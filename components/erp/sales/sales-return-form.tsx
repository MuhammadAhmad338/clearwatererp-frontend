"use client";

import { useState } from "react";
import { createSalesReturn } from "@/app/actions/sales";
import { ActionForm } from "@/components/ui/action-form";
import { Field, SelectField } from "@/components/ui/form";
import { todayIso } from "@/lib/dates";
import { formatMoney, formatQty } from "@/lib/format";
import type { SalesInvoice, WarehouseDto } from "@/lib/types";

const inputClass =
  "block w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right text-sm tabular-nums shadow-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

/** Goods a customer sends back against a posted invoice. Each line can return up to (quantity − already returned). */
export function SalesReturnForm({
  invoice,
  warehouses,
  disabledReason,
}: {
  invoice: SalesInvoice;
  warehouses: WarehouseDto[];
  disabledReason?: string;
}) {
  const lines = invoice.lines;
  const [qty, setQty] = useState<Record<string, string>>({});

  // Preview: (net + GST) per unit × quantity, less the invoice's withholding tax share.
  const gross = lines.reduce((sum, l) => {
    const q = Number(qty[l.id] || 0);
    return Number.isFinite(q) && l.quantity > 0 ? sum + (l.lineTotal / l.quantity) * q : sum;
  }, 0);
  const net = lines.reduce((sum, l) => {
    const q = Number(qty[l.id] || 0);
    return Number.isFinite(q) && l.quantity > 0 ? sum + (l.netAmount / l.quantity) * q : sum;
  }, 0);
  const beforeTax = invoice.subTotal - invoice.discountTotal;
  const whtShare = beforeTax > 0 ? (invoice.withholdingTaxAmount * net) / beforeTax : 0;
  const payload = lines.map((l) => ({ salesInvoiceLineId: l.id, quantity: qty[l.id] ?? "" }));
  const active = warehouses.filter((w) => w.isActive);

  return (
    <ActionForm action={createSalesReturn} submitLabel="Record return" pendingLabel="Recording…" disabled={!!disabledReason} className="space-y-6">
      {disabledReason && <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{disabledReason}</p>}
      <input type="hidden" name="salesInvoiceId" value={invoice.id} />
      <input type="hidden" name="lines" value={JSON.stringify(payload)} />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th className="pb-2">Product</th>
              <th className="pb-2 text-right">Invoiced</th>
              <th className="pb-2 text-right">Already returned</th>
              <th className="pb-2 text-right">Can return</th>
              <th className="pb-2 pl-4 text-right">Return now</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lines.map((l) => {
              const remaining = l.quantity - l.returnedQuantity;
              const value = qty[l.id] ?? "";
              const over = value !== "" && Number(value) > remaining;
              return (
                <tr key={l.id}>
                  <td className="py-2.5">
                    <p className="font-medium text-slate-900">{l.productName}</p>
                    <p className="font-mono text-xs text-slate-500">
                      {l.sku} · {formatMoney(l.unitPrice)} / {l.unit}
                      {l.productType === "Service" && <span className="ml-1 font-sans">(service)</span>}
                    </p>
                  </td>
                  <td className="py-2.5 text-right tabular-nums">{formatQty(l.quantity)}</td>
                  <td className="py-2.5 text-right tabular-nums text-slate-500">{formatQty(l.returnedQuantity)}</td>
                  <td className="py-2.5 text-right font-medium tabular-nums">
                    {formatQty(remaining)} {l.unit}
                  </td>
                  <td className="py-2.5 pl-4">
                    <div className="flex flex-col items-end gap-1">
                      <input
                        type="number"
                        min="0"
                        max={remaining}
                        step="any"
                        aria-label={`Return quantity for ${l.productName}`}
                        disabled={remaining <= 0}
                        value={value}
                        placeholder="0"
                        onChange={(e) => setQty((q) => ({ ...q, [l.id]: e.target.value }))}
                        className={`${inputClass} ${over ? "border-red-400" : ""} disabled:bg-slate-50`}
                      />
                      {remaining > 0 && (
                        <button
                          type="button"
                          onClick={() => setQty((q) => ({ ...q, [l.id]: String(remaining) }))}
                          className="text-xs font-semibold text-brand-600 hover:text-brand-700"
                        >
                          All
                        </button>
                      )}
                      {over && <span className="text-xs text-red-600">Max {formatQty(remaining)}</span>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-4">
        <Field label="Reason" name="reason" maxLength={500} placeholder="e.g. Damaged in transit" className="sm:col-span-2" required />
        <SelectField
          label="Goods come back into"
          name="warehouseId"
          defaultValue={invoice.warehouseId}
          options={active.map((w) => ({ value: w.id, label: `${w.code} · ${w.name}` }))}
        />
        <Field label="Return date" name="returnDate" type="date" max={todayIso()} hint="Defaults to today." />
      </div>
      <p className="text-right text-sm text-slate-600">
        Approximate credit to {invoice.customerName}:{" "}
        <span className="font-semibold text-slate-900">{formatMoney(gross - whtShare)}</span>
        {whtShare > 0 && (
          <span className="block text-xs text-slate-400">
            {formatMoney(gross)} less {formatMoney(whtShare)} withholding tax already deducted on the invoice.
          </span>
        )}
      </p>
    </ActionForm>
  );
}
