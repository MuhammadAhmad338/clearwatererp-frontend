"use client";

import { useState } from "react";
import { saveBom } from "@/app/actions/manufacturing";
import { XIcon } from "@/components/icons";
import { ActionForm } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { CheckboxField, Field, TextareaField } from "@/components/ui/form";
import { formatMoney } from "@/lib/format";
import type { ProductOption } from "@/lib/types";
import { ProductPicker } from "../product-picker";

export type InitialBomLine = {
  componentId: string;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  wastagePercent: number;
  unitCost: number;
  notes: string | null;
};

type Line = {
  key: number;
  component: ProductOption | null;
  pendingText: string;
  quantity: string;
  wastagePercent: string;
  notes: string;
};

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm tabular-nums shadow-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

let nextKey = 1;
const blankLine = (): Line => ({ key: nextKey++, component: null, pendingText: "", quantity: "", wastagePercent: "", notes: "" });
const num = (v: string) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/**
 * Create/edit a bill of materials: what goes into the finished product, with the normal cutting
 * loss per component. The estimate uses each component's current average cost.
 */
export function BomForm({
  id,
  initial,
  disabledReason,
}: {
  id?: string;
  initial?: {
    code?: string;
    name?: string;
    product?: ProductOption | null;
    outputQuantity?: number;
    labourCostPerUnit?: number;
    overheadCostPerUnit?: number;
    isDefault?: boolean;
    isActive?: boolean;
    notes?: string | null;
    lines?: InitialBomLine[];
  };
  disabledReason?: string;
}) {
  const [product, setProduct] = useState<ProductOption | null>(initial?.product ?? null);
  const [productText, setProductText] = useState("");
  const [name, setName] = useState(initial?.name ?? "");
  const [output, setOutput] = useState(String(initial?.outputQuantity ?? 1));
  const [labour, setLabour] = useState(initial?.labourCostPerUnit ? String(initial.labourCostPerUnit) : "");
  const [overhead, setOverhead] = useState(initial?.overheadCostPerUnit ? String(initial.overheadCostPerUnit) : "");
  const [lines, setLines] = useState<Line[]>(() =>
    initial?.lines?.length
      ? initial.lines.map((l) => ({
          key: nextKey++,
          pendingText: "",
          component: { id: l.componentId, sku: l.sku, name: l.name, unitSymbol: l.unit, onHand: Number.NaN, type: "Stock", costPrice: l.unitCost },
          quantity: String(l.quantity),
          wastagePercent: l.wastagePercent ? String(l.wastagePercent) : "",
          notes: l.notes ?? "",
        }))
      : [blankLine()],
  );
  const [showErrors, setShowErrors] = useState(false);

  const update = (key: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const unfinished = (l: Line) => !l.component && !!(l.pendingText.trim() || l.quantity);
  const validate = () => {
    if (!product) {
      setShowErrors(true);
      return productText.trim() ? `Choose the finished product from the list (“${productText.trim()}” was typed but not selected).` : "Choose the finished product.";
    }
    const i = lines.findIndex(unfinished);
    if (i >= 0) {
      setShowErrors(true);
      return `Line ${i + 1}: choose a component from the list.`;
    }
    if (lines.some((l) => l.component?.id === product.id)) return "A product can't be a component of itself.";
    const ids = lines.filter((l) => l.component).map((l) => l.component!.id);
    if (new Set(ids).size !== ids.length) return "Each component can appear only once; add the quantities together.";
    if (!ids.length) return "Add at least one component.";
    return null;
  };

  const chosen = lines.filter((l) => l.component);
  const outputQty = num(output) > 0 ? num(output) : 1;
  const material = chosen.reduce((sum, l) => sum + num(l.quantity) * (1 + num(l.wastagePercent) / 100) * l.component!.costPrice, 0) / outputQty;
  const unitCost = material + num(labour) + num(overhead);
  const salePrice = product?.salePrice ?? 0;
  const payload = chosen.map((l) => ({ componentId: l.component!.id, quantity: l.quantity, wastagePercent: l.wastagePercent, notes: l.notes }));

  return (
    <ActionForm action={saveBom} submitLabel={id ? "Save BOM" : "Create BOM"} disabled={!!disabledReason} validate={validate} className="space-y-6">
      {disabledReason && <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{disabledReason}</p>}
      {id && <input type="hidden" name="id" value={id} />}
      <input type="hidden" name="productId" value={product?.id ?? ""} />
      <input type="hidden" name="lines" value={JSON.stringify(payload)} />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <p className="mb-1.5 block text-sm font-medium text-slate-700">Finished product</p>
          <ProductPicker
            prefer={["FinishedGood"]}
            preferLabel="finished goods"
            value={product}
            invalid={showErrors && !product}
            onTextChange={setProductText}
            onChange={(p) => {
              setProduct(p);
              if (p && !name) setName(p.name);
            }}
          />
        </div>
        <Field label="Name" name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} required className="sm:col-span-2" placeholder="e.g. Army bed, standard" />
        <Field label="Code" name="code" defaultValue={initial?.code ?? ""} maxLength={30} placeholder="Auto (BOM-00001)" />
        <Field
          label="Makes"
          name="outputQuantity"
          type="number"
          min="0"
          step="any"
          value={output}
          onChange={(e) => setOutput(e.target.value)}
          hint={`Units of ${product?.unitSymbol ?? "the product"} the quantities below make. Usually 1.`}
        />
        <Field
          label="Labour per unit"
          name="labourCostPerUnit"
          type="number"
          min="0"
          step="any"
          value={labour}
          onChange={(e) => setLabour(e.target.value)}
          placeholder="0"
          hint="Estimated mazdoori per finished unit."
        />
        <Field
          label="Overhead per unit"
          name="overheadCostPerUnit"
          type="number"
          min="0"
          step="any"
          value={overhead}
          onChange={(e) => setOverhead(e.target.value)}
          placeholder="0"
          hint="Bijli, diesel, machine wear per unit."
        />
      </div>

      <div>
        <p className="text-sm font-semibold text-slate-900">Components</p>
        <p className="text-xs text-slate-500">
          Quantity before wastage (e.g. 4.5 CFT of shisham), plus the normal loss in cutting and finishing. Production uses quantity + wastage;
          anything lost beyond that shows up in the wastage report.
        </p>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="pb-2 font-semibold">Component</th>
                <th className="w-28 pb-2 pl-2 font-semibold">Quantity</th>
                <th className="w-24 pb-2 pl-2 font-semibold">Wastage %</th>
                <th className="w-48 pb-2 pl-2 font-semibold">Notes</th>
                <th className="w-28 pb-2 pl-2 text-right font-semibold">Est. cost</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody>
              {lines.map((line, i) => (
                <tr key={line.key} className="align-top">
                  <td className="py-1.5">
                    <ProductPicker
                      prefer={["RawMaterial"]}
                      preferLabel="raw materials"
                      value={line.component}
                      invalid={showErrors && unfinished(line)}
                      onTextChange={(pendingText) => update(line.key, { pendingText })}
                      onChange={(component) => update(line.key, { component })}
                    />
                  </td>
                  <td className="py-1.5 pl-2">
                    <input
                      aria-label={`Line ${i + 1} quantity`}
                      type="number"
                      min="0"
                      step="any"
                      value={line.quantity}
                      placeholder={line.component?.unitSymbol ?? ""}
                      onChange={(e) => update(line.key, { quantity: e.target.value })}
                      className={inputClass}
                    />
                  </td>
                  <td className="py-1.5 pl-2">
                    <input
                      aria-label={`Line ${i + 1} wastage percent`}
                      type="number"
                      min="0"
                      max="100"
                      step="any"
                      value={line.wastagePercent}
                      placeholder="0"
                      onChange={(e) => update(line.key, { wastagePercent: e.target.value })}
                      className={inputClass}
                    />
                  </td>
                  <td className="py-1.5 pl-2">
                    <input
                      aria-label={`Line ${i + 1} notes`}
                      value={line.notes}
                      maxLength={500}
                      onChange={(e) => update(line.key, { notes: e.target.value })}
                      className={inputClass}
                    />
                  </td>
                  <td className="py-1.5 pl-2 pt-3.5 text-right tabular-nums text-slate-600">
                    {line.component ? formatMoney(num(line.quantity) * (1 + num(line.wastagePercent) / 100) * line.component.costPrice) : "—"}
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
          + Add component
        </button>
      </div>

      <div className="flex flex-col gap-6 border-t border-slate-100 pt-6 sm:flex-row sm:items-start">
        <div className="flex-1 space-y-4">
          <TextareaField label="Notes" name="notes" defaultValue={initial?.notes ?? ""} rows={2} maxLength={2000} />
          <CheckboxField
            label="Default recipe for this product"
            name="isDefault"
            defaultChecked={initial?.isDefault ?? true}
            hint="Used when a production order doesn't name a BOM. Other BOMs for the product stop being the default."
          />
          {id && <CheckboxField label="Active" name="isActive" defaultChecked={initial?.isActive ?? true} hint="Inactive BOMs can't be used for new production orders." />}
        </div>
        <dl className="w-full max-w-xs text-sm sm:ml-auto">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Estimate per unit (today&apos;s costs)</p>
          <div className="flex justify-between py-1">
            <dt className="text-slate-500">Material incl. wastage</dt>
            <dd className="tabular-nums">{formatMoney(material)}</dd>
          </div>
          <div className="flex justify-between py-1">
            <dt className="text-slate-500">Labour + overhead</dt>
            <dd className="tabular-nums">{formatMoney(num(labour) + num(overhead))}</dd>
          </div>
          <div className="mt-1 flex justify-between border-t border-slate-200 pt-2 text-base font-semibold">
            <dt>Unit cost</dt>
            <dd className="tabular-nums">{formatMoney(unitCost)}</dd>
          </div>
          {salePrice > 0 && (
            <div className={`flex justify-between py-1 ${salePrice - unitCost < 0 ? "text-red-600" : "text-emerald-700"}`}>
              <dt>Margin at {formatMoney(salePrice)}</dt>
              <dd className="tabular-nums">{formatMoney(salePrice - unitCost)}</dd>
            </div>
          )}
        </dl>
      </div>
    </ActionForm>
  );
}
