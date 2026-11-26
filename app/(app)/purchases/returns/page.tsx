import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, EmptyState, FilterBar, FilterDate, NoAccess, PageHeader, Pagination, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, qs } from "@/lib/erp";
import { formatDate, formatMoney } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import { dateParam, hrefWith, pageParam, param, type SearchParams } from "@/lib/search-params";
import type { PagedResult, PurchaseReturn } from "@/lib/types";

export const metadata: Metadata = { title: "Purchase returns" };

export default function ReturnsPage({ searchParams }: PageProps<"/purchases/returns">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Returns searchParams={searchParams} />
    </Suspense>
  );
}

async function Returns({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="purchase returns" />;

  const supplierId = param(sp, "supplierId");
  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const page = pageParam(sp);
  const data = await erpFetch<PagedResult<PurchaseReturn>>(`/api/purchases/returns${qs({ supplierId, from, to, page, pageSize: 25 })}`);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase returns"
        description="Goods sent back to suppliers. To make a return, open the posted bill and choose “Return items”."
      />
      <Card bodyClassName="">
        <FilterBar action="/purchases/returns">
          {supplierId && <input type="hidden" name="supplierId" value={supplierId} />}
          <FilterDate name="from" label="From" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState title="No returns found" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Return</Th>
                <Th>Supplier</Th>
                <Th>Bill</Th>
                <Th>Reason</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/purchases/returns/${r.id}`} className="font-mono font-semibold text-slate-900 hover:text-brand-700">
                      {r.number}
                    </Link>
                    <p className="text-xs text-slate-500">{formatDate(r.returnDate)}</p>
                  </Td>
                  <Td>
                    <Link href={`/suppliers/${r.supplierId}`} className="text-slate-900 hover:text-brand-700">
                      {r.supplierName}
                    </Link>
                    <p className="font-mono text-xs text-slate-500">{r.supplierCode}</p>
                  </Td>
                  <Td>
                    <Link href={`/purchases/bills/${r.purchaseBillId}`} className="font-mono text-brand-600 hover:text-brand-700">
                      {r.billNumber}
                    </Link>
                  </Td>
                  <Td className="max-w-xs text-slate-600">{r.reason}</Td>
                  <Td align="right" className="font-semibold">
                    {formatMoney(r.total)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={data.page} pageSize={data.pageSize} totalCount={data.totalCount} hrefFor={(n) => hrefWith("/purchases/returns", sp, { page: String(n) })} />
      </Card>
    </div>
  );
}
