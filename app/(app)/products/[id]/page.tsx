import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteProduct } from "@/app/actions/erp";
import { MovementTypeBadge } from "@/components/erp/stock-badges";
import { ProductForm } from "@/components/erp/product-form";
import { ConfirmAction } from "@/components/ui/action-form";
import { Badge, Card, EmptyState, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { KIND_LABELS, listHrefFor } from "@/lib/product-kind";
import { getAppUser } from "@/lib/auth";
import { erpFetch, erpGetOr404, qs } from "@/lib/erp";
import { formatDateTime, formatMoney, formatQty } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import type { CategoryDto, PagedResult, ProductDto, StockLevelDto, StockMovementDto, UnitDto } from "@/lib/types";

export const metadata: Metadata = { title: "Product" };

export default function ProductPage({ params }: PageProps<"/products/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/products/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.InventoryView)) return <NoAccess what="products" />;

  const product = await erpGetOr404<ProductDto>(`/api/products/${encodeURIComponent(id)}`);
  const [categories, units, levels, movements] = await Promise.all([
    erpFetch<CategoryDto[]>("/api/categories"),
    erpFetch<UnitDto[]>("/api/units"),
    erpFetch<PagedResult<StockLevelDto>>(`/api/stock/levels${qs({ productId: product.id, includeZero: true, pageSize: 100 })}`),
    erpFetch<PagedResult<StockMovementDto>>(`/api/stock/movements${qs({ productId: product.id, pageSize: 10 })}`),
  ]);
  const write = writeAccess(user, P.InventoryManage);
  const isStock = product.type === "Stock";
  const low = isStock && product.reorderLevel > 0 && product.onHand <= product.reorderLevel;

  return (
    <>
      <PageHeader
        back={listHrefFor(product.kind)}
        title={
          <span className="flex flex-wrap items-center gap-3">
            {product.name}
            {!product.isActive && <Badge>Inactive</Badge>}
            {product.type === "Service" ? (
              <Badge tone="blue">Service</Badge>
            ) : (
              product.kind && <Badge tone={product.kind === "RawMaterial" ? "amber" : "gray"}>{KIND_LABELS[product.kind]}</Badge>
            )}
            {low && <Badge tone="amber">Low stock</Badge>}
          </span>
        }
        description={
          <>
            <span className="font-mono">{product.sku}</span>
            {product.barcode && <> · Barcode {product.barcode}</>}
            {product.categoryName && <> · {product.categoryName}</>}
          </>
        }
        actions={
          <ConfirmAction
            action={deleteProduct}
            fields={{ id: product.id }}
            label="Delete product"
            confirmText={`Delete ${product.name}? Products with stock history can't be deleted; mark them inactive instead.`}
            disabled={!write.allowed}
            disabledReason={write.reason}
          />
        }
      />

      <dl className="grid gap-4 sm:grid-cols-4">
        {[
          { label: "On hand", value: isStock ? `${formatQty(product.onHand)} ${product.unitSymbol}` : "Not stocked" },
          { label: "Reorder level", value: isStock ? `${formatQty(product.reorderLevel)} ${product.unitSymbol}` : "—" },
          { label: "Cost price", value: formatMoney(product.costPrice) },
          { label: "Sale price", value: formatMoney(product.salePrice) },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <dt className="text-sm text-slate-500">{s.label}</dt>
            <dd className="mt-1.5 text-lg font-semibold">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 xl:grid-cols-5">
        <Card title="Details" className="xl:col-span-3">
          <ProductForm product={product} categories={categories} units={units} disabledReason={write.allowed ? undefined : write.reason} />
        </Card>

        <div className="space-y-6 xl:col-span-2">
          {isStock && (
            <Card title="Stock by warehouse" bodyClassName="">
              {levels.items.length === 0 ? (
                <EmptyState
                  title="No stock yet"
                  description={
                    can(user, P.StockAdjust) ? (
                      <Link href="/stock/adjust?opening=1" className="font-semibold text-brand-600">
                        Enter opening stock
                      </Link>
                    ) : undefined
                  }
                />
              ) : (
                <Table>
                  <thead>
                    <tr>
                      <Th>Warehouse</Th>
                      <Th align="right">Quantity</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {levels.items.map((l) => (
                      <tr key={l.warehouseId}>
                        <Td>
                          <span className="font-mono text-xs text-slate-500">{l.warehouseCode}</span> {l.warehouseName}
                        </Td>
                        <Td align="right">
                          {formatQty(l.quantity)} {l.unitSymbol}
                        </Td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card>
          )}

          {isStock && (
            <Card
              title="Recent movements"
              bodyClassName=""
              actions={
                <Link href={`/stock/movements?productId=${product.id}`} className="text-sm font-semibold text-brand-600 hover:text-brand-700">
                  View all
                </Link>
              }
            >
              {movements.items.length === 0 ? (
                <EmptyState title="No movements yet" />
              ) : (
                <ul className="divide-y divide-slate-100">
                  {movements.items.map((m) => (
                    <li key={m.id} className="flex items-start justify-between gap-3 px-5 py-3 text-sm">
                      <div>
                        <MovementTypeBadge type={m.type} />
                        <p className="mt-1 text-xs text-slate-500">
                          {formatDateTime(m.createdAt)} · {m.warehouseCode}
                          {m.note && ` · ${m.note}`}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className={`font-semibold ${m.quantity < 0 ? "text-red-600" : "text-emerald-700"}`}>
                          {m.quantity > 0 ? "+" : ""}
                          {formatQty(m.quantity)}
                        </p>
                        <p className="text-xs text-slate-500">→ {formatQty(m.balanceAfter)}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
