import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { OrderStatusBadge } from "@/components/erp/purchasing/badges";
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
import { formatDate, formatMoney, humanize } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import { dateParam, hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { PURCHASE_ORDER_STATUSES, type PagedResult, type PurchaseOrderSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Purchase orders" };

export default function PurchaseOrdersPage({ searchParams }: PageProps<"/purchases/orders">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="purchase orders" />;

  const search = param(sp, "search");
  const status = oneOf(sp, "status", PURCHASE_ORDER_STATUSES);
  const supplierId = param(sp, "supplierId");
  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const page = pageParam(sp);

  const data = await erpFetch<PagedResult<PurchaseOrderSummary>>(
    `/api/purchases/orders${qs({ search, status, supplierId, from, to, page, pageSize: 25 })}`,
  );
  const write = writeAccess(user, P.PurchasesManage);
  const filtered = !!(search || status || supplierId || from || to);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase orders"
        description="What you've ordered from suppliers. Approve an order, then receive goods against it with a bill."
        actions={
          write.allowed ? (
            <Link href={`/purchases/orders/new${supplierId ? `?supplierId=${supplierId}` : ""}`} className={buttonClass()}>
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
        <FilterBar action="/purchases/orders">
          {supplierId && <input type="hidden" name="supplierId" value={supplierId} />}
          <FilterSearch defaultValue={search} placeholder="Order number or supplier…" />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[{ value: "", label: "All statuses" }, ...PURCHASE_ORDER_STATUSES.map((s) => ({ value: s, label: humanize(s) }))]}
          />
          <FilterDate name="from" label="From" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? "No orders match" : "No purchase orders yet"}
            description={filtered ? "Try other filters." : "Create an order to tell a supplier what you need."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Supplier</Th>
                <Th>Dates</Th>
                <Th>Status</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((o) => (
                <tr key={o.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/purchases/orders/${o.id}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                      {o.number}
                    </Link>
                    <p className="text-xs text-slate-500">{o.warehouseName}</p>
                  </Td>
                  <Td>
                    <Link href={`/suppliers/${o.supplierId}`} className="text-slate-900 hover:text-brand-700">
                      {o.supplierName}
                    </Link>
                    <p className="font-mono text-xs text-slate-500">{o.supplierCode}</p>
                  </Td>
                  <Td className="text-slate-600">
                    <p>{formatDate(o.orderDate)}</p>
                    {o.expectedDate && <p className="text-xs">Expected {formatDate(o.expectedDate)}</p>}
                  </Td>
                  <Td>
                    <OrderStatusBadge status={o.status} />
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
          hrefFor={(n) => hrefWith("/purchases/orders", sp, { page: String(n) })}
        />
      </Card>
    </div>
  );
}
