import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { ProductionStatusBadge } from "@/components/erp/sales/badges";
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
import { formatDate, formatQty, humanize } from "@/lib/format";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import { dateParam, hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { PRODUCTION_ORDER_STATUSES, type PagedResult, type ProductionOrderSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Production orders" };

export default function ProductionOrdersPage({ searchParams }: PageProps<"/manufacturing/orders">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!hasFeature(user, "Manufacturing")) return <PlanUpgrade module="Manufacturing" />;
  if (!can(user, P.ManufacturingView)) return <NoAccess what="production orders" />;

  const search = param(sp, "search");
  const status = oneOf(sp, "status", PRODUCTION_ORDER_STATUSES);
  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const page = pageParam(sp);
  const data = await erpFetch<PagedResult<ProductionOrderSummary>>(
    `/api/manufacturing/orders${qs({ search, status, from, to, page, pageSize: 25 })}`,
  );
  const write = writeAccess(user, P.ManufacturingManage);
  const filtered = !!(search || status || from || to);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Production orders"
        description="Job cards: issue material from the store to the factory floor, receive finished goods, and see what was wasted."
        actions={
          write.allowed ? (
            <Link href="/manufacturing/orders/new" className={buttonClass()}>
              <PlusIcon className="size-4" /> New production order
            </Link>
          ) : (
            <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
              <PlusIcon className="size-4" /> New production order
            </span>
          )
        }
      />
      <Card bodyClassName="">
        <FilterBar action="/manufacturing/orders">
          <FilterSearch defaultValue={search} placeholder="Order no. or product…" />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[{ value: "", label: "All statuses" }, ...PRODUCTION_ORDER_STATUSES.map((s) => ({ value: s, label: humanize(s) }))]}
          />
          <FilterDate name="from" label="Started from" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? "No production orders match" : "No production orders yet"}
            description={filtered ? "Try other filters." : "Plan a batch from a bill of materials, e.g. 100 beds for a tender."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Product</Th>
                <Th>Dates</Th>
                <Th>Status</Th>
                <Th align="right">Produced</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((o) => {
                const late = o.dueDate && o.dueDate < today && (o.status === "Released" || o.status === "InProgress");
                return (
                  <tr key={o.id} className="hover:bg-slate-50/60">
                    <Td>
                      <Link href={`/manufacturing/orders/${o.id}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                        {o.number}
                      </Link>
                      {o.salesOrderNumber && <p className="text-xs text-slate-500">For {o.salesOrderNumber}</p>}
                    </Td>
                    <Td>
                      <p className="text-slate-900">{o.productName}</p>
                      <p className="font-mono text-xs text-slate-500">{o.productSku}</p>
                    </Td>
                    <Td className="text-slate-600">
                      <p>{formatDate(o.startDate)}</p>
                      {o.dueDate && <p className={`text-xs ${late ? "font-medium text-red-600" : ""}`}>Due {formatDate(o.dueDate)}</p>}
                    </Td>
                    <Td>
                      <ProductionStatusBadge status={o.status} />
                    </Td>
                    <Td align="right" className="tabular-nums">
                      {formatQty(o.producedQuantity)} / {formatQty(o.plannedQuantity)}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pagination
          page={data.page}
          pageSize={data.pageSize}
          totalCount={data.totalCount}
          hrefFor={(n) => hrefWith("/manufacturing/orders", sp, { page: String(n) })}
        />
      </Card>
    </div>
  );
}
