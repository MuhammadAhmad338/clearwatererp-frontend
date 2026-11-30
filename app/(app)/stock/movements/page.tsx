import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MovementTypeBadge } from "@/components/erp/stock-badges";
import { StockHeader } from "@/components/erp/stock-tabs";
import {
  Card,
  EmptyState,
  FilterBar,
  FilterDate,
  FilterSelect,
  NoAccess,
  Pagination,
  Table,
  TableSkeleton,
  Td,
  Th,
} from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, qs } from "@/lib/erp";
import { KIND_GROUP_OPTIONS, KIND_GROUPS, type KindGroup } from "@/lib/product-kind";

import { formatDateTime, formatMoney, formatQty, humanize } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import { dateParam, hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { STOCK_MOVEMENT_TYPES, type PagedResult, type ProductDto, type StockMovementDto, type WarehouseDto } from "@/lib/types";

export const metadata: Metadata = { title: "Stock movements" };

export default function MovementsPage({ searchParams }: PageProps<"/stock/movements">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Movements searchParams={searchParams} />
    </Suspense>
  );
}

async function Movements({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.InventoryView)) return <NoAccess what="stock" />;

  const productId = param(sp, "productId");
  const warehouseId = param(sp, "warehouseId");
  const referenceId = param(sp, "referenceId");
  const type = oneOf(sp, "type", STOCK_MOVEMENT_TYPES);
  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const group = oneOf(sp, "group", (Object.keys(KIND_GROUPS) as KindGroup[]));
  const page = pageParam(sp);

  const [data, warehouses, product] = await Promise.all([
    erpFetch<PagedResult<StockMovementDto>>(
      `/api/stock/movements${qs({
        productId,
        warehouseId,
        referenceId,
        type,
        kind: group ? KIND_GROUPS[group] : [],
        from: from ? `${from}T00:00:00Z` : undefined,
        // "to" is a whole day: include everything until its end.
        to: to ? `${to}T23:59:59Z` : undefined,
        page,
        pageSize: 50,
      })}`,
    ),
    erpFetch<WarehouseDto[]>("/api/warehouses?includeInactive=true"),
    productId ? erpFetch<ProductDto>(`/api/products/${encodeURIComponent(productId)}`).catch(() => null) : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6">
      <StockHeader user={user} current="/stock/movements" description="The stock ledger: every change to stock, newest first. Entries are never edited." />
      <Card bodyClassName="">
        <FilterBar action="/stock/movements">
          {productId && <input type="hidden" name="productId" value={productId} />}
          {referenceId && <input type="hidden" name="referenceId" value={referenceId} />}
          <FilterSelect
            name="warehouseId"
            label="Warehouse"
            defaultValue={warehouseId}
            options={[{ value: "", label: "All warehouses" }, ...warehouses.map((w) => ({ value: w.id, label: `${w.code} · ${w.name}` }))]}
          />
          <FilterSelect
            name="type"
            label="Type"
            defaultValue={type}
            options={[{ value: "", label: "All types" }, ...STOCK_MOVEMENT_TYPES.map((t) => ({ value: t, label: humanize(t) }))]}
          />
          <FilterSelect name="group" label="Items" defaultValue={group} options={KIND_GROUP_OPTIONS} />
          <FilterDate name="from" label="From" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        {(product || referenceId) && (
          <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-3 text-sm">
            {product && (
              <span className="rounded-full bg-brand-50 px-3 py-1 text-brand-800">
                Product: <span className="font-medium">{product.name}</span>{" "}
                <Link href={hrefWith("/stock/movements", sp, { productId: "", page: "" })} className="ml-1 font-semibold" aria-label="Remove product filter">
                  ×
                </Link>
              </span>
            )}
            {referenceId && (
              <span className="rounded-full bg-brand-50 px-3 py-1 text-brand-800">
                One document{" "}
                <Link href={hrefWith("/stock/movements", sp, { referenceId: "", page: "" })} className="ml-1 font-semibold" aria-label="Remove document filter">
                  ×
                </Link>
              </span>
            )}
          </div>
        )}
        {data.items.length === 0 ? (
          <EmptyState title="No movements found" description="Try other filters." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Product</Th>
                <Th>Type</Th>
                <Th>Warehouse</Th>
                <Th align="right">Change</Th>
                <Th align="right">Balance</Th>
                <Th align="right">Unit cost</Th>
                <Th>Note / by</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((m) => (
                <tr key={m.id}>
                  <Td className="whitespace-nowrap text-slate-600">
                    <Link href={hrefWith("/stock/movements", {}, { referenceId: m.referenceId })} className="hover:text-brand-700" title="Show this whole document">
                      {formatDateTime(m.createdAt)}
                    </Link>
                  </Td>
                  <Td>
                    <Link href={`/products/${m.productId}`} className="font-medium text-slate-900 hover:text-brand-700">
                      {m.productName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{m.sku}</span>
                      {m.productKind === "RawMaterial" && " · Raw material"}
                    </p>
                  </Td>
                  <Td>
                    <MovementTypeBadge type={m.type} />
                  </Td>
                  <Td className="font-mono text-xs">{m.warehouseCode}</Td>
                  <Td align="right" className={`font-semibold ${m.quantity < 0 ? "text-red-600" : "text-emerald-700"}`}>
                    {m.quantity > 0 ? "+" : ""}
                    {formatQty(m.quantity)}
                  </Td>
                  <Td align="right">{formatQty(m.balanceAfter)}</Td>
                  <Td align="right" className="text-slate-600">{m.unitCost === null ? "—" : formatMoney(m.unitCost)}</Td>
                  <Td className="max-w-xs text-xs text-slate-600">
                    {m.referenceType === "PurchaseBill" && (
                      <Link href={`/purchases/bills/${m.referenceId}`} className="font-semibold text-brand-600 hover:text-brand-700">
                        View bill
                      </Link>
                    )}
                    {m.referenceType === "PurchaseReturn" && (
                      <Link href={`/purchases/returns/${m.referenceId}`} className="font-semibold text-brand-600 hover:text-brand-700">
                        View return
                      </Link>
                    )}
                    {m.note && <p>{m.note}</p>}
                    {m.createdBy && <p className="text-slate-400">{m.createdBy}</p>}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          totalCount={data.totalCount}
          hrefFor={(p) => hrefWith("/stock/movements", sp, { page: String(p) })}
        />
      </Card>
    </div>
  );
}
