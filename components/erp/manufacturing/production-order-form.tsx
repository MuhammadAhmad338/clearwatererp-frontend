"use client";

import Link from "next/link";
import { useState } from "react";
import { saveProductionOrder } from "@/app/actions/manufacturing";
import { ActionForm } from "@/components/ui/action-form";
import { Field, TextareaField } from "@/components/ui/form";
import type { BomSummary, WarehouseDto } from "@/lib/types";

/** Best guess at which warehouse plays which role, from its code or name. */
function guess(warehouses: WarehouseDto[], words: string[]) {
  return warehouses.find((w) => words.some((word) => `${w.code} ${w.name}`.toLowerCase().includes(word)))?.id;
}

/**
 * Plan a production batch from a bill of materials. The order copies the BOM's components
 * when it is saved, so later BOM edits don't change it.
 */
export function ProductionOrderForm({
  boms,
  warehouses,
  id,
  initial,
  disabledReason,
}: {
  boms: BomSummary[];
  warehouses: WarehouseDto[];
  id?: string;
  initial?: {
    billOfMaterialsId?: string | null;
    plannedQuantity?: number;
    rawMaterialWarehouseId?: string;
    wipWarehouseId?: string;
    finishedGoodsWarehouseId?: string;
    salesOrderId?: string | null;
    salesOrderNumber?: string | null;
    startDate?: string;
    dueDate?: string | null;
    notes?: string | null;
  };
  disabledReason?: string;
}) {
  const active = warehouses.filter((w) => w.isActive);
  const [raw, setRaw] = useState(initial?.rawMaterialWarehouseId ?? guess(active, ["raw", "store", "lakri"]) ?? "");
  const [wip, setWip] = useState(initial?.wipWarehouseId ?? guess(active, ["wip", "floor", "factory", "workshop"]) ?? "");
  const [fg, setFg] = useState(
    initial?.finishedGoodsWarehouseId ?? guess(active, ["finished", "fg", "godown"]) ?? active.find((w) => w.isDefault)?.id ?? "",
  );
  const [bomId, setBomId] = useState(initial?.billOfMaterialsId ?? "");
  const bom = boms.find((b) => b.id === bomId);
  const sameAsWip = wip !== "" && (wip === raw || wip === fg);

  if (boms.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        Create a bill of materials first: the recipe for what you&apos;re making.{" "}
        <Link href="/manufacturing/boms/new" className="font-semibold text-brand-600">
          New BOM
        </Link>
      </p>
    );
  }
  if (active.length < 2) {
    return (
      <p className="text-sm text-slate-600">
        Production needs a separate factory-floor (WIP) warehouse besides the store and finished goods godown.{" "}
        <Link href="/warehouses" className="font-semibold text-brand-600">
          Add warehouses
        </Link>
      </p>
    );
  }

  const options = active.map((w) => ({ value: w.id, label: `${w.code} · ${w.name}` }));
  const select = (label: string, name: string, value: string, onChange: (v: string) => void, hint: string, error?: string) => (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-slate-700">
        {label}
      </label>
      <select
        id={name}
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm shadow-xs outline-none focus:ring-4 ${
          error ? "border-red-400 focus:ring-red-500/15" : "border-slate-300 focus:border-brand-500 focus:ring-brand-500/15"
        }`}
      >
        <option value="">Choose…</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <p className={`mt-1.5 text-xs ${error ? "text-red-600" : "text-slate-500"}`}>{error ?? hint}</p>
    </div>
  );

  return (
    <ActionForm
      action={saveProductionOrder}
      submitLabel={id ? "Save" : "Create production order"}
      disabled={!!disabledReason}
      validate={() => (sameAsWip ? "The factory floor (WIP) must be a different warehouse from the store and the finished goods godown." : null)}
      className="space-y-6"
    >
      {disabledReason && <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{disabledReason}</p>}
      {id && <input type="hidden" name="id" value={id} />}
      {initial?.salesOrderId && <input type="hidden" name="salesOrderId" value={initial.salesOrderId} />}
      {initial?.salesOrderNumber && (
        <p className="rounded-lg bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
          For sales order <span className="font-semibold">{initial.salesOrderNumber}</span>.
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <label htmlFor="billOfMaterialsId" className="mb-1.5 block text-sm font-medium text-slate-700">
            Bill of materials
          </label>
          <select
            id="billOfMaterialsId"
            name="billOfMaterialsId"
            value={bomId}
            onChange={(e) => setBomId(e.target.value)}
            required
            className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
          >
            <option value="">Choose what to make…</option>
            {boms.map((b) => (
              <option key={b.id} value={b.id}>
                {b.productName} · {b.code}
                {b.isDefault ? " (default)" : ""}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-xs text-slate-500">{bom ? `${bom.name} · ${bom.lineCount} components` : "The recipe to make."}</p>
        </div>
        <Field
          label="Quantity to make"
          name="plannedQuantity"
          type="number"
          min="0"
          step="any"
          defaultValue={initial?.plannedQuantity ?? ""}
          required
        />
        <div />
        {select("Raw material store", "rawMaterialWarehouseId", raw, setRaw, "Material is issued from here.")}
        {select(
          "Factory floor (WIP)",
          "wipWarehouseId",
          wip,
          setWip,
          "Material waits here while it's being worked on.",
          sameAsWip ? "Must differ from the store and the finished goods godown." : undefined,
        )}
        {select("Finished goods into", "finishedGoodsWarehouseId", fg, setFg, "Finished units are received here.")}
        <div />
        <Field label="Start date" name="startDate" type="date" defaultValue={initial?.startDate} hint="Defaults to today." />
        <Field label="Due date" name="dueDate" type="date" defaultValue={initial?.dueDate ?? ""} hint="Optional" />
      </div>

      <TextareaField label="Notes" name="notes" defaultValue={initial?.notes ?? ""} rows={2} maxLength={2000} />
    </ActionForm>
  );
}

