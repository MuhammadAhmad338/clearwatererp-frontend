import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SalesDocStatusBadge } from "@/components/erp/sales/badges";
import { PlusIcon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button-class";
import {
  Card,
  EmptyState,
  FilterBar,
  FilterCheckbox,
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
import { formatDate, formatQty } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import { dateParam, hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { SALES_DOCUMENT_STATUSES, type DeliveryChallanSummary, type PagedResult } from "@/lib/types";

export const metadata: Metadata = { title: "Delivery challans" };

export default function ChallansPage({ searchParams }: PageProps<"/sales/challans">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Challans searchParams={searchParams} />
    </Suspense>
  );
}

async function Challans({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="delivery challans" />;

  const search = param(sp, "search");
  const status = oneOf(sp, "status", SALES_DOCUMENT_STATUSES);
  const customerId = param(sp, "customerId");
  const uninvoicedOnly = param(sp, "uninvoicedOnly") === "true";
  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const page = pageParam(sp);

  const data = await erpFetch<PagedResult<DeliveryChallanSummary>>(
    `/api/sales/challans${qs({ search, status, customerId, uninvoicedOnly, from, to, page, pageSize: 25 })}`,
  );
  const write = writeAccess(user, P.SalesManage);
  const filtered = !!(search || status || customerId || uninvoicedOnly || from || to);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Delivery challans"
        description="Gate passes for goods leaving the warehouse. Posting takes the stock out; invoice the challan afterwards."
        actions={
          write.allowed ? (
            <Link href="/sales/challans/new" className={buttonClass()}>
              <PlusIcon className="size-4" /> New challan
            </Link>
          ) : (
            <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
              <PlusIcon className="size-4" /> New challan
            </span>
          )
        }
      />
      <Card bodyClassName="">
        <FilterBar action="/sales/challans">
          {customerId && <input type="hidden" name="customerId" value={customerId} />}
          <FilterSearch defaultValue={search} placeholder="Challan no., vehicle or customer…" />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[{ value: "", label: "All statuses" }, ...SALES_DOCUMENT_STATUSES.map((s) => ({ value: s, label: s }))]}
          />
          <FilterDate name="from" label="From" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
          <FilterCheckbox name="uninvoicedOnly" label="Not yet invoiced" defaultChecked={uninvoicedOnly} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? "No challans match" : "No delivery challans yet"}
            description={filtered ? "Try other filters." : "Dispatch goods from a confirmed sales order, or create a challan directly."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Challan</Th>
                <Th>Customer</Th>
                <Th>Date</Th>
                <Th>Status</Th>
                <Th align="right">Quantity</Th>
                <Th align="right">Invoiced</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/sales/challans/${c.id}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                      {c.number ?? "Draft"}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {c.warehouseName}
                      {c.salesOrderNumber && <> · {c.salesOrderNumber}</>}
                    </p>
                  </Td>
                  <Td>
                    <Link href={`/customers/${c.customerId}`} className="text-slate-900 hover:text-brand-700">
                      {c.customerName}
                    </Link>
                    <p className="font-mono text-xs text-slate-500">{c.customerCode}</p>
                  </Td>
                  <Td className="text-slate-600">
                    <p>{formatDate(c.challanDate)}</p>
                    {c.vehicleNumber && <p className="text-xs">{c.vehicleNumber}</p>}
                  </Td>
                  <Td>
                    <SalesDocStatusBadge status={c.status} />
                  </Td>
                  <Td align="right">{formatQty(c.totalQuantity)}</Td>
                  <Td align="right" className={c.status === "Posted" && c.invoicedQuantity < c.totalQuantity ? "font-medium text-amber-700" : "text-slate-600"}>
                    {formatQty(c.invoicedQuantity)}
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
          hrefFor={(n) => hrefWith("/sales/challans", sp, { page: String(n) })}
        />
      </Card>
    </div>
  );
}
