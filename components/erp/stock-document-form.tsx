"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { postStockAdjustment, postStockTransfer } from "@/app/actions/erp";
import { XIcon } from "@/components/icons";
import { ActionForm } from "@/components/ui/action-form";
import { buttonClass } from "@/components/ui/button-class";
import { Field, SelectField, TextareaField } from "@/components/ui/form";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import {
  draftCleared,
  lineAdded,
  lineChanged,
  lineRemoved,
  openingStockToggled,
  selectDraftsRestored,
  selectStockDraft,
  type DraftLine,
} from "@/lib/store/slices/drafts";
import type { WarehouseDto } from "@/lib/types";
import { ProductPicker } from "./product-picker";

const inputClass =
  "block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-xs outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15";

/**
 * Opening stock / adjustment (mode "adjust") or warehouse transfer (mode "transfer").
 * Lines live in the Redux drafts slice (kept across navigation and reloads, per user)
 * and are sent as JSON in a hidden "lines" field.
 */
export function StockDocumentForm({
  mode,
  warehouses,
  defaultOpening = false,
  disabledReason,
}: {
  mode: "adjust" | "transfer";
  warehouses: WarehouseDto[];
  defaultOpening?: boolean;
  disabledReason?: string;
}) {
  const dispatch = useAppDispatch();
  const { lines, isOpeningStock: opening } = useAppSelector((state) => selectStockDraft(state, mode));
  const restored = useAppSelector(selectDraftsRestored);
  const setOpening = (value: boolean) => dispatch(openingStockToggled({ kind: mode, value }));

  // "Enter opening stock" links (?opening=1) win over a restored draft, applied once.
  const presetApplied = useRef(false);
  useEffect(() => {
    if (restored && defaultOpening && !presetApplied.current) {
      presetApplied.current = true;
      dispatch(openingStockToggled({ kind: mode, value: true }));
    }
  }, [restored, defaultOpening, dispatch, mode]);

  const active = warehouses.filter((w) => w.isActive);
  const defaultWh = active.find((w) => w.isDefault) ?? active[0];
  const whOptions = active.map((w) => ({ value: w.id, label: `${w.code} · ${w.name}` }));
  const isAdjust = mode === "adjust";

  const update = (key: string, changes: Partial<Omit<DraftLine, "key">>) => dispatch(lineChanged({ kind: mode, key, changes }));
  // Text typed in a product box but not picked (not part of the saved draft).
  const [pendingText, setPendingText] = useState<Record<string, string>>({});
  const [showLineErrors, setShowLineErrors] = useState(false);
  const unfinished = (l: DraftLine) => !l.product && !!((pendingText[l.key] ?? "").trim() || l.quantity || l.unitCost);
  const validate = () => {
    const i = lines.findIndex(unfinished);
    if (i >= 0) {
      setShowLineErrors(true);
      const typed = (pendingText[lines[i].key] ?? "").trim();
      return `Line ${i + 1}: choose a product from the list${typed ? ` (“${typed}” was typed but not selected)` : ""}.`;
    }
    if (!lines.some((l) => l.product)) return "Add at least one product.";
    return null;
  };
  const draftCount = lines.filter((l) => l.product).length;

  const payload = lines
    .filter((l) => l.product)
    .map((l) => {
      const qty = l.quantity.trim();
      const signed = isAdjust && !opening && l.direction === "remove" && qty ? `-${qty.replace(/^-/, "")}` : qty;
      return {
        productId: l.product!.id,
        quantity: signed,
        ...(isAdjust && (opening || l.direction === "add") && l.unitCost.trim() ? { unitCost: l.unitCost.trim() } : {}),
      };
    });

  if (active.length === 0) {
    return (
      <p className="text-sm text-slate-600">
        Add a warehouse first.{" "}
        <Link href="/warehouses" className="font-semibold text-brand-600">Go to warehouses</Link>
      </p>
    );
  }
  if (!isAdjust && active.length < 2) {
    return <p className="text-sm text-slate-600">Transfers need at least two active warehouses.</p>;
  }

  return (
    <ActionForm
      action={isAdjust ? postStockAdjustment : postStockTransfer}
      submitLabel={isAdjust ? (opening ? "Post opening stock" : "Post adjustment") : "Post transfer"}
      pendingLabel="Posting…"
      disabled={!!disabledReason}
      onSuccess={() => dispatch(draftCleared(mode))}
      validate={validate}
      resetOnSuccess
      className="space-y-6"
    >
      {disabledReason && <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{disabledReason}</p>}
      <input type="hidden" name="lines" value={JSON.stringify(payload)} />

      {isAdjust ? (
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="Warehouse" name="warehouseId" defaultValue={defaultWh?.id} options={whOptions} required />
          <div>
            <p className="mb-1.5 text-sm font-medium text-slate-700">Type</p>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 text-sm font-medium">
              {[
                { v: false, label: "Adjustment" },
                { v: true, label: "Opening stock" },
              ].map((o) => (
                <button
                  key={o.label}
                  type="button"
                  onClick={() => setOpening(o.v)}
                  className={`rounded-md py-1.5 ${opening === o.v ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}
                >
                  {o.label}
                </button>
              ))}
            </div>
            <input type="hidden" name="isOpeningStock" value={String(opening)} />
          </div>
          <Field
            label="Reason"
            name="reason"
            className="sm:col-span-2"
            maxLength={500}
            placeholder={opening ? "Opening stock when starting ClearwaterERP" : "e.g. Stock count 30 Nov, damaged in storage"}
            defaultValue={opening ? "Opening stock" : ""}
            key={String(opening)}
            required
          />
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField label="From warehouse" name="fromWarehouseId" defaultValue={defaultWh?.id} options={whOptions} required />
          <SelectField
            label="To warehouse"
            name="toWarehouseId"
            defaultValue={active.find((w) => w.id !== defaultWh?.id)?.id}
            options={whOptions}
            required
          />
          <TextareaField label="Note" name="note" className="sm:col-span-2" rows={2} maxLength={500} placeholder="Optional" />
        </div>
      )}

      <div>
        <p className="text-sm font-semibold text-slate-900">Products</p>
        <p className="text-xs text-slate-500">
          {isAdjust
            ? opening
              ? "Quantities you already have in this warehouse. Unit cost is optional."
              : "Choose Add for found or returned stock, Remove for damage, loss or a count that came up short."
            : "Quantities to move. The source warehouse must have enough stock."}
        </p>
        <div className="mt-3 space-y-3">
          {lines.map((line, i) => (
            <div key={line.key} className="grid items-start gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-[1fr_auto_8rem_8rem_auto]">
              <ProductPicker
                value={line.product}
                onChange={(product) => update(line.key, { product })}
                invalid={showLineErrors && unfinished(line)}
                onTextChange={(text) => setPendingText((t) => ({ ...t, [line.key]: text }))}
              />
              {isAdjust && !opening ? (
                <select
                  aria-label="Add or remove"
                  value={line.direction}
                  onChange={(e) => update(line.key, { direction: e.target.value as DraftLine["direction"] })}
                  className={inputClass}
                >
                  <option value="add">Add</option>
                  <option value="remove">Remove</option>
                </select>
              ) : (
                <span className="hidden sm:block" />
              )}
              <input
                aria-label={`Line ${i + 1} quantity`}
                type="number"
                min="0"
                step="any"
                placeholder={`Qty${line.product ? ` (${line.product.unitSymbol})` : ""}`}
                value={line.quantity}
                onChange={(e) => update(line.key, { quantity: e.target.value })}
                className={inputClass}
              />
              {isAdjust && (opening || line.direction === "add") ? (
                <input
                  aria-label={`Line ${i + 1} unit cost`}
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Unit cost"
                  value={line.unitCost}
                  onChange={(e) => update(line.key, { unitCost: e.target.value })}
                  className={inputClass}
                />
              ) : (
                <span className="hidden sm:block" />
              )}
              <button
                type="button"
                onClick={() => dispatch(lineRemoved({ kind: mode, key: line.key }))}
                className="justify-self-end rounded-md p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label={`Remove line ${i + 1}`}
              >
                <XIcon className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button type="button" onClick={() => dispatch(lineAdded(mode))} className={buttonClass("ghost", "sm")}>
            + Add product
          </button>
          {draftCount > 0 && (
            <span className="flex items-center gap-3 text-xs text-slate-500">
              Draft saved on this device
              <button
                type="button"
                onClick={() => confirm("Discard these lines?") && dispatch(draftCleared(mode))}
                className="font-semibold text-slate-600 hover:text-red-600"
              >
                Discard draft
              </button>
            </span>
          )}
        </div>
      </div>
    </ActionForm>
  );
}
