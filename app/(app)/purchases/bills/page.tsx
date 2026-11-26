import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BillStatusBadge } from "@/components/erp/purchasing/badges";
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
import { todayIso } from "@/lib/dates";
import { erpFetch, qs } from "@/lib/erp";
import { formatDate, formatMoney } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import { dateParam, hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import { PURCHASE_BILL_STATUSES, type PagedResult, type PurchaseBillSummary } from "@/lib/types";

export const metadata: Metadata = { title: "Bills" };

export default function BillsPage({ searchParams }: PageProps<"/purchases/bills">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Bills searchParams={searchParams} />
    </Suspense>
  );
}

async function Bills({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="bills" />;

  const search = param(sp, "search");
  const status = oneOf(sp, "status", PURCHASE_BILL_STATUSES);
  const supplierId = param(sp, "supplierId");
  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const page = pageParam(sp);

  const data = await erpFetch<PagedResult<PurchaseBillSummary>>(
    `/api/purchases/bills${qs({ search, status, supplierId, from, to, page, pageSize: 25 })}`,
  );
  const write = writeAccess(user, P.PurchasesManage);
  const filtered = !!(search || status || supplierId || from || to);
  const today = todayIso();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bills"
        description="Supplier invoices. Posting a bill brings the stock in and adds to what you owe the supplier."
        actions={
          write.allowed ? (
            <Link href={`/purchases/bills/new${supplierId ? `?supplierId=${supplierId}` : ""}`} className={buttonClass()}>
              <PlusIcon className="size-4" /> New bill
            </Link>
          ) : (
            <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
              <PlusIcon className="size-4" /> New bill
            </span>
          )
        }
      />
      <Card bodyClassName="">
        <FilterBar action="/purchases/bills">
          {supplierId && <input type="hidden" name="supplierId" value={supplierId} />}
          <FilterSearch defaultValue={search} placeholder="Bill no., supplier invoice no. or supplier…" />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[{ value: "", label: "All statuses" }, ...PURCHASE_BILL_STATUSES.map((s) => ({ value: s, label: s }))]}
          />
          <FilterDate name="from" label="From" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={filtered ? "No bills match" : "No bills yet"}
            description={filtered ? "Try other filters." : "Enter a supplier's invoice, or receive goods from a purchase order."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Bill</Th>
                <Th>Supplier</Th>
                <Th>Dates</Th>
                <Th>Status</Th>
                <Th align="right">Total</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((b) => {
                const overdue = b.status === "Posted" && b.dueDate < today;
                return (
                  <tr key={b.id} className="hover:bg-slate-50/60">
                    <Td>
                      <Link href={`/purchases/bills/${b.id}`} className="font-mono text-sm font-semibold text-slate-900 hover:text-brand-700">
                        {b.number ?? "Draft"}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {[b.supplierInvoiceNumber && `Invoice ${b.supplierInvoiceNumber}`, b.purchaseOrderNumber].filter(Boolean).join(" · ") ||
                          b.warehouseName}
                      </p>
                    </Td>
                    <Td>
                      <Link href={`/suppliers/${b.supplierId}`} className="text-slate-900 hover:text-brand-700">
                        {b.supplierName}
                      </Link>
                      <p className="font-mono text-xs text-slate-500">{b.supplierCode}</p>
                    </Td>
                    <Td className="text-slate-600">
                      <p>{formatDate(b.billDate)}</p>
                      <p className={`text-xs ${overdue ? "font-medium text-red-600" : ""}`}>Due {formatDate(b.dueDate)}</p>
                    </Td>
                    <Td>
                      <BillStatusBadge status={b.status} />
                    </Td>
                    <Td align="right" className={`font-semibold ${b.status === "Voided" ? "text-slate-400 line-through" : ""}`}>
                      {formatMoney(b.total)}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
        <Pagination page={data.page} pageSize={data.pageSize} totalCount={data.totalCount} hrefFor={(n) => hrefWith("/purchases/bills", sp, { page: String(n) })} />
      </Card>
    </div>
  );
}
