import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SalesOrderStatusBadge } from "@/components/erp/sales/badges";
import { PlusIcon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button-class";
import {
  Card,
  EmptyState,
  FilterBar,
  FilterDate,
  FilterSearch,
  FilterSelect,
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
import { formatDate, formatMoney, formatQty, humanize } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import { dateParam, hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { SALES_ORDER_STATUSES, type PagedResult, type SalesOrderSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Sales orders" };

export default function SalesOrdersPage({ searchParams }: PageProps<"/sales/orders">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="sales orders" />;

  const search = param(sp, "search");
  const status = oneOf(sp, "status", SALES_ORDER_STATUSES);
  const customerId = param(sp, "customerId");
  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const page = pageParam(sp);

  const data = await erpFetch<PagedResult<SalesOrderSummary>>(
    `/api/sales/orders${qs({ search, status, customerId, from, to, page, pageSize: 25 })}`,
  );
  const write = writeAccess(user, P.SalesManage);
  const filtered = !!(search || status || customerId || from || to);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales orders"
        description="Customer orders and tenders. Confirm an order, dispatch it on challans (in parts if needed), then invoice."
        actions={
          write.allowed ? (
            <Link href={`/sales/orders/new${customerId ? `?customerId=${customerId}` : ""}`} className={buttonClass()}>
              <PlusIcon className="size-4" /> New order
            </Link>
          ) : (
            <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
              <PlusIcon className="size-4" /> New order
            </span>
          )
        }
      />
      <Card bodyClassName="">
        <FilterBar action="/sales/orders">
          {customerId && <input type="hidden" name="customerId" value={customerId} />}
          <FilterSearch defaultValue={search} placeholder="Order no., customer reference or customer…" />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[{ value: "", label: "All statuses" }, ...SALES_ORDER_STATUSES.map((s) => ({ value: s, label: humanize(s) }))]}
          />
          <FilterDate name="from" label="From" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? "No orders match" : "No sales orders yet"}
            description={filtered ? "Try other filters." : "Create an order when a customer or tender confirms what they want."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Dates</Th>
                <Th>Status</Th>
                <Th align="right">Delivered</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/sales/orders/${o.id}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                      {o.number}
                    </Link>
                    {o.customerReference && <p className="text-xs text-slate-500">Ref {o.customerReference}</p>}
                  </Td>
                  <Td>
                    <Link href={`/customers/${o.customerId}`} className="text-slate-900 hover:text-brand-700">
                      {o.customerName}
                    </Link>
                    <p className="font-mono text-xs text-slate-500">{o.customerCode}</p>
                  </Td>
                  <Td className="text-slate-600">
                    <p>{formatDate(o.orderDate)}</p>
                    {o.deliveryDate && <p className="text-xs">Deliver by {formatDate(o.deliveryDate)}</p>}
                  </Td>
                  <Td>
                    <SalesOrderStatusBadge status={o.status} />
                  </Td>
                  <Td align="right" className="tabular-nums text-slate-600">
                    {formatQty(o.deliveredQuantity)} / {formatQty(o.orderedQuantity)}
                    <p className="text-xs text-slate-400">{formatQty(o.invoicedQuantity)} invoiced</p>
                  </Td>
                  <Td align="right" className="font-semibold">
                    {formatMoney(o.total)}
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
          hrefFor={(n) => hrefWith("/sales/orders", sp, { page: String(n) })}
        />
      </Card>
    </div>
  );
}
