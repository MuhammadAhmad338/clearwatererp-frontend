import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  Card,
  EmptyState,
  FilterBar,
  FilterDate,
  NoAccess,
  PageHeader,
  Pagination,
  Table,
  TableSkeleton,
  Td,
  Th,
} from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, qs } from "@/lib/erp";
import { formatDate, formatMoney } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import { dateParam, hrefWith, pageParam, param, type SearchParams } from "@/lib/search-params";
import type { PagedResult, SalesReturn } from "@/lib/types";

export const metadata: Metadata = { title: "Sales returns" };

export default function SalesReturnsPage({ searchParams }: PageProps<"/sales/returns">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Returns searchParams={searchParams} />
    </Suspense>
  );
}

async function Returns({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="sales returns" />;

  const customerId = param(sp, "customerId");
  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const page = pageParam(sp);
  const data = await erpFetch<PagedResult<SalesReturn>>(`/api/sales/returns${qs({ customerId, from, to, page, pageSize: 25 })}`);
  const filtered = !!(customerId || from || to);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales returns"
        description="Goods customers sent back. To record one, open the posted invoice and choose “Return items”."
      />
      <Card bodyClassName="">
        <FilterBar action="/sales/returns">
          {customerId && <input type="hidden" name="customerId" value={customerId} />}
          <FilterDate name="from" label="From" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState title={filtered ? "No returns match" : "No sales returns yet"} description={filtered ? "Try other dates." : undefined} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Return</Th>
                <Th>Customer</Th>
                <Th>Invoice</Th>
                <Th>Date</Th>
                <Th>Reason</Th>
                <Th align="right">Credited</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/sales/returns/${r.id}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                      {r.number}
                    </Link>
                  </Td>
                  <Td>
                    <Link href={`/customers/${r.customerId}`} className="text-slate-900 hover:text-brand-700">
                      {r.customerName}
                    </Link>
                  </Td>
                  <Td>
                    <Link href={`/sales/invoices/${r.salesInvoiceId}`} className="font-mono text-brand-600 hover:text-brand-700">
                      {r.invoiceNumber}
                    </Link>
                  </Td>
                  <Td className="text-slate-600">{formatDate(r.returnDate)}</Td>
                  <Td className="max-w-xs truncate text-slate-600">{r.reason}</Td>
                  <Td align="right" className="font-semibold">
                    {formatMoney(r.creditedToCustomer)}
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
          hrefFor={(n) => hrefWith("/sales/returns", sp, { page: String(n) })}
        />
      </Card>
    </div>
  );
}
