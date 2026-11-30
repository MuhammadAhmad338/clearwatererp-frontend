import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StockHeader } from "@/components/erp/stock-tabs";
import { Card, EmptyState, FilterBar, FilterSelect, NoAccess, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, qs } from "@/lib/erp";
import { KIND_GROUP_OPTIONS, KIND_GROUPS, type KindGroup } from "@/lib/product-kind";
import { oneOf, type SearchParams } from "@/lib/search-params";
import { formatQty } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import type { LowStockDto } from "@/lib/types";

export const metadata: Metadata = { title: "Low stock" };

export default function LowStockPage({ searchParams }: PageProps<"/stock/low">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <LowStock searchParams={searchParams} />
    </Suspense>
  );
}

async function LowStock({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.InventoryView)) return <NoAccess what="stock" />;
  const group = oneOf(sp, "group", (Object.keys(KIND_GROUPS) as KindGroup[]));
  const items = await erpFetch<LowStockDto[]>(`/api/stock/low${qs({ kind: group ? KIND_GROUPS[group] : [] })}`);

  return (
    <div className="space-y-6">
      <StockHeader user={user} current="/stock/low" description="Products at or below their reorder level, across all warehouses." />
      <Card bodyClassName="">
        <FilterBar action="/stock/low">
          <FilterSelect name="group" label="Items" defaultValue={group} options={KIND_GROUP_OPTIONS} />
        </FilterBar>
        {items.length === 0 ? (
          <EmptyState title="Nothing is running low" description="Set a reorder level on products to be warned here." />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th align="right">On hand</Th>
                <Th align="right">Reorder level</Th>
                <Th align="right">Short by</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((i) => (
                <tr key={i.productId}>
                  <Td>
                    <Link href={`/products/${i.productId}`} className="font-medium text-slate-900 hover:text-brand-700">
                      {i.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{i.sku}</span>
                      {i.productKind === "RawMaterial" && " · Raw material"}
                    </p>
                  </Td>
                  <Td align="right" className={i.onHand <= 0 ? "font-semibold text-red-600" : "font-semibold text-amber-700"}>
                    {formatQty(i.onHand)} {i.unitSymbol}
                  </Td>
                  <Td align="right">
                    {formatQty(i.reorderLevel)} {i.unitSymbol}
                  </Td>
                  <Td align="right" className="text-slate-600">
                    {formatQty(Math.max(0, i.reorderLevel - i.onHand))} {i.unitSymbol}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
