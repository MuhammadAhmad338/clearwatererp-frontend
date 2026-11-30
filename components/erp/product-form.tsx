import { saveProduct } from "@/app/actions/erp";
import { ActionForm } from "@/components/ui/action-form";
import { CheckboxField, Field, SelectField, TextareaField } from "@/components/ui/form";
import { KIND_HINTS, KIND_LABELS } from "@/lib/product-kind";
import { PRODUCT_KINDS, type CategoryDto, type ProductDto, type ProductKind, type UnitDto } from "@/lib/types";

export function ProductForm({
  product,
  categories,
  units,
  disabledReason,
  defaultKind,
}: {
  product?: ProductDto;
  /** Preselected kind for a new product (e.g. from the Raw materials page). */
  defaultKind?: ProductKind;
  categories: CategoryDto[];
  units: UnitDto[];
  disabledReason?: string;
}) {
  const disabled = !!disabledReason;
  return (
    <ActionForm action={saveProduct} submitLabel={product ? "Save product" : "Create product"} disabled={disabled} className="space-y-6">
      {product && <input type="hidden" name="id" value={product.id} />}
      {disabledReason && <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">{disabledReason}</p>}
      <fieldset disabled={disabled} className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Name" name="name" defaultValue={product?.name} maxLength={200} className="sm:col-span-2" required />
          <SelectField
            label="Type"
            name="type"
            defaultValue={product?.type ?? "Stock"}
            options={[
              { value: "Stock", label: "Stock item (tracked)" },
              { value: "Service", label: "Service (not stocked)" },
            ]}
          />
        </div>
        <SelectField
          label="Kind"
          name="kind"
          defaultValue={product?.kind ?? defaultKind ?? "TradingGood"}
          options={PRODUCT_KINDS.map((k) => ({ value: k, label: `${KIND_LABELS[k]} · ${KIND_HINTS[k]}` }))}
          hint="Raw materials are listed on their own page and suggested on purchases and BOM components. Ignored for services."
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="SKU" name="sku" defaultValue={product?.sku} maxLength={50} hint="Your unique product code." required />
          <Field label="Barcode" name="barcode" defaultValue={product?.barcode ?? ""} maxLength={50} hint="Optional. Scan it to fill." />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField
            label="Category"
            name="categoryId"
            defaultValue={product?.categoryId ?? ""}
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            placeholder="No category"
          />
          <SelectField
            label="Unit"
            name="unitId"
            defaultValue={product?.unitId ?? units[0]?.id}
            options={units.map((u) => ({ value: u.id, label: `${u.name} (${u.symbol})` }))}
            required
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Cost price" name="costPrice" type="number" step="0.01" min="0" defaultValue={product?.costPrice ?? 0} />
          <Field label="Sale price" name="salePrice" type="number" step="0.01" min="0" defaultValue={product?.salePrice ?? 0} />
          <Field
            label="Reorder level"
            name="reorderLevel"
            type="number"
            step="0.001"
            min="0"
            defaultValue={product?.reorderLevel ?? 0}
            hint="Shown in low stock at or below this."
          />
        </div>
        <TextareaField label="Description" name="description" defaultValue={product?.description ?? ""} maxLength={2000} rows={3} />
        {product && <CheckboxField label="Active" name="isActive" defaultChecked={product.isActive} hint="Inactive products are hidden from lists and pickers." />}
      </fieldset>
    </ActionForm>
  );
}
