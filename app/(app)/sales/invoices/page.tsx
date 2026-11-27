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
import { formatDate, formatMoney } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import { dateParam, hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { SALES_DOCUMENT_STATUSES, type PagedResult, type SalesInvoiceSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Invoices" };

export default function InvoicesPage({ searchParams }: PageProps<"/sales/invoices">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Invoices searchParams={searchParams} />
    </Suspense>
  );
}

async function Invoices({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="invoices" />;

  const search = param(sp, "search");
  const status = oneOf(sp, "status", SALES_DOCUMENT_STATUSES);
  const customerId = param(sp, "customerId");
  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const page = pageParam(sp);

  const data = await erpFetch<PagedResult<SalesInvoiceSummary>>(
    `/api/sales/invoices${qs({ search, status, customerId, from, to, page, pageSize: 25 })}`,
  );
  const write = writeAccess(user, P.SalesManage);
  const filtered = !!(search || status || customerId || from || to);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Invoices"
        description="Bills to customers. Posting adds to what the customer owes and takes out any stock not already sent on a challan."
        actions={
          write.allowed ? (
            <Link href={`/sales/invoices/new${customerId ? `?customerId=${customerId}` : ""}`} className={buttonClass()}>
              <PlusIcon className="size-4" /> New invoice
            </Link>
          ) : (
            <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
              <PlusIcon className="size-4" /> New invoice
            </span>
          )
        }
      />
      <Card bodyClassName="">
        <FilterBar action="/sales/invoices">
          {customerId && <input type="hidden" name="customerId" value={customerId} />}
          <FilterSearch defaultValue={search} placeholder="Invoice no., customer reference or customer…" />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[{ value: "", label: "All statuses" }, ...SALES_DOCUMENT_STATUSES.map((s) => ({ value: s, label: s }))]}
          />
          <FilterDate name="from" label="From" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? "No invoices match" : "No invoices yet"}
            description={filtered ? "Try other filters." : "Create an invoice, or bill a posted delivery challan."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Invoice</Th>
                <Th>Customer</Th>
                <Th>Dates</Th>
                <Th>Status</Th>
                <Th align="right">Total</Th>
                <Th align="right">Net receivable</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((i) => {
                const overdue = i.status === "Posted" && i.dueDate < today;
                return (
                  <tr key={i.id} className="hover:bg-slate-50/60">
                    <Td>
                      <Link href={`/sales/invoices/${i.id}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                        {i.number ?? "Draft"}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {i.salesOrderNumber ?? i.warehouseName}
                        {i.customerReference && <> · Ref {i.customerReference}</>}
                      </p>
                    </Td>
                    <Td>
                      <Link href={`/customers/${i.customerId}`} className="text-slate-900 hover:text-brand-700">
                        {i.customerName}
                      </Link>
                      <p className="font-mono text-xs text-slate-500">{i.customerCode}</p>
                    </Td>
                    <Td className="text-slate-600">
                      <p>{formatDate(i.invoiceDate)}</p>
                      <p className={`text-xs ${overdue ? "font-medium text-red-600" : ""}`}>Due {formatDate(i.dueDate)}</p>
                    </Td>
                    <Td>
                      <SalesDocStatusBadge status={i.status} />
                    </Td>
                    <Td align="right">{formatMoney(i.total)}</Td>
                    <Td align="right" className="font-semibold">
                      {formatMoney(i.netReceivable)}
                      {(i.withholdingTaxAmount > 0 || i.retentionAmount > 0) && (
                        <p className="text-xs font-normal text-slate-400">after WHT / retention</p>
                      )}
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
          hrefFor={(n) => hrefWith("/sales/invoices", sp, { page: String(n) })}
        />
      </Card>
    </div>
  );
}
