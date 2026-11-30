import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StockHeader } from "@/components/erp/stock-tabs";
import {
  Card,
  EmptyState,
  FilterBar,
  FilterCheckbox,
  FilterSearch,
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

import { formatQty } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import { hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import type { PagedResult, StockLevelDto, WarehouseDto } from "@/lib/types";

export const metadata: Metadata = { title: "Stock levels" };

export default function StockPage({ searchParams }: PageProps<"/stock">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <StockLevels searchParams={searchParams} />
    </Suspense>
  );
}

async function StockLevels({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.InventoryView)) return <NoAccess what="stock" />;

  const search = param(sp, "search");
  const warehouseId = param(sp, "warehouseId");
  const includeZero = param(sp, "includeZero") === "1";
  const group = oneOf(sp, "group", (Object.keys(KIND_GROUPS) as KindGroup[]));
  const kind = group ? KIND_GROUPS[group] : [];
  const page = pageParam(sp);

  const [data, warehouses] = await Promise.all([
    erpFetch<PagedResult<StockLevelDto>>(`/api/stock/levels${qs({ search, warehouseId, includeZero, kind, page, pageSize: 50 })}`),
    erpFetch<WarehouseDto[]>("/api/warehouses?includeInactive=true"),
  ]);

  return (
    <div className="space-y-6">
      <StockHeader user={user} current="/stock" description="How much of each product is in each warehouse." />
      <Card bodyClassName="">
        <FilterBar action="/stock">
          <FilterSearch defaultValue={search} placeholder="Search product, SKU or barcode…" />
          <FilterSelect
            name="warehouseId"
            label="Warehouse"
            defaultValue={warehouseId}
            options={[{ value: "", label: "All warehouses" }, ...warehouses.map((w) => ({ value: w.id, label: `${w.code} · ${w.name}` }))]}
          />
          <FilterSelect name="group" label="Items" defaultValue={group} options={KIND_GROUP_OPTIONS} />
          <FilterCheckbox name="includeZero" label="Include zero quantities" defaultChecked={includeZero} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title="No stock found"
            description={
              can(user, P.StockAdjust) ? (
                <>
                  Record what you have with{" "}
                  <Link href="/stock/adjust?opening=1" className="font-semibold text-brand-600">
                    opening stock
                  </Link>
                  .
                </>
              ) : (
                "Try other filters."
              )
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Warehouse</Th>
                <Th align="right">Quantity</Th>
                <Th><span className="sr-only">History</span></Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((l) => (
                <tr key={`${l.productId}-${l.warehouseId}`}>
                  <Td>
                    <Link href={`/products/${l.productId}`} className="font-medium text-slate-900 hover:text-brand-700">
                      {l.productName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{l.sku}</span>
                      {l.productKind === "RawMaterial" && " · Raw material"}
                    </p>
                  </Td>
                  <Td>
                    <span className="font-mono text-xs text-slate-500">{l.warehouseCode}</span> {l.warehouseName}
                  </Td>
                  <Td align="right" className={l.quantity < 0 ? "font-semibold text-red-600" : l.quantity === 0 ? "text-slate-400" : "font-medium"}>
                    {formatQty(l.quantity)} {l.unitSymbol}
                  </Td>
                  <Td align="right">
                    <Link
                      href={`/stock/movements?productId=${l.productId}&warehouseId=${l.warehouseId}`}
                      className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                    >
                      History
                    </Link>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={data.page} pageSize={data.pageSize} totalCount={data.totalCount} hrefFor={(p) => hrefWith("/stock", sp, { page: String(p) })} />
      </Card>
    </div>
  );
}
