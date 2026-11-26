import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StockHeader } from "@/components/erp/stock-tabs";
import { Card, EmptyState, NoAccess, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { formatQty } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import type { LowStockDto } from "@/lib/types";

export const metadata: Metadata = { title: "Low stock" };

export default function LowStockPage() {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <LowStock />
    </Suspense>
  );
}

async function LowStock() {
  const user = await getAppUser();
  if (!can(user, P.InventoryView)) return <NoAccess what="stock" />;
  const items = await erpFetch<LowStockDto[]>("/api/stock/low");

  return (
    <div className="space-y-6">
      <StockHeader user={user} current="/stock/low" description="Products at or below their reorder level, across all warehouses." />
      <Card bodyClassName="">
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
                    <p className="font-mono text-xs text-slate-500">{i.sku}</p>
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
