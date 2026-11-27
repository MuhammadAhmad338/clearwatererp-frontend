import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { Card, EmptyState, FilterBar, FilterDate, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, qs } from "@/lib/erp";
import { formatMoney, formatQty } from "@/lib/format";
import { can, hasFeature, P } from "@/lib/permissions";
import { dateParam, type SearchParams } from "@/lib/search-params";
import type { WastageReportRow } from "@/lib/types";

export const metadata: Metadata = { title: "Wastage report" };

export default function WastagePage({ searchParams }: PageProps<"/manufacturing/wastage">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!hasFeature(user, "Manufacturing")) return <PlanUpgrade module="Manufacturing" />;
  if (!can(user, P.ManufacturingView)) return <NoAccess what="the wastage report" />;

  const from = dateParam(sp, "from");
  const to = dateParam(sp, "to");
  const rows = await erpFetch<WastageReportRow[]>(`/api/manufacturing/reports/wastage${qs({ from, to })}`);
  const totalExcess = rows.reduce((sum, r) => sum + r.excessValue, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Wastage report"
        description="Material actually used against what the BOMs allow, over completed production orders. The biggest excess comes first: that's where to look for theft or careless cutting."
      />
      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <dt className="text-sm text-slate-500">Lost beyond the BOMs</dt>
          <dd className={`mt-1.5 text-2xl font-semibold ${totalExcess > 0 ? "text-red-600" : ""}`}>{formatMoney(totalExcess)}</dd>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <dt className="text-sm text-slate-500">Components over their allowance</dt>
          <dd className="mt-1.5 text-2xl font-semibold">{rows.filter((r) => r.excessQuantity > 0).length}</dd>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <dt className="text-sm text-slate-500">Components tracked</dt>
          <dd className="mt-1.5 text-2xl font-semibold">{rows.length}</dd>
        </div>
      </dl>
      <Card bodyClassName="">
        <FilterBar action="/manufacturing/wastage">
          <FilterDate name="from" label="Completed from" defaultValue={from} />
          <FilterDate name="to" label="To" defaultValue={to} />
        </FilterBar>
        {rows.length === 0 ? (
          <EmptyState
            title="No completed production yet"
            description="Figures appear once production orders are completed, because only then is the leftover material known."
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Component</Th>
                <Th align="right">Orders</Th>
                <Th align="right">BOM quantity</Th>
                <Th align="right">Actually used</Th>
                <Th align="right">Wastage</Th>
                <Th align="right">Excess</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => {
                const over = r.excessQuantity > 0;
                return (
                  <tr key={r.componentId} className={over ? "bg-red-50/40" : ""}>
                    <Td>
                      <Link href={`/products/${r.componentId}`} className="font-medium text-slate-900 hover:text-brand-700">
                        {r.name}
                      </Link>
                      <p className="font-mono text-xs text-slate-500">{r.sku}</p>
                    </Td>
                    <Td align="right">{r.orderCount}</Td>
                    <Td align="right">
                      {formatQty(r.standardQuantity)} {r.unit}
                    </Td>
                    <Td align="right">{formatQty(r.actualUsed)}</Td>
                    <Td align="right">
                      <span className={over ? "font-semibold text-red-600" : ""}>
                        {r.actualWastagePercent === null ? "—" : `${r.actualWastagePercent}%`}
                      </span>
                      <span className="block text-xs text-slate-400">allowed {r.expectedWastagePercent}%</span>
                    </Td>
                    <Td align="right" className={over ? "font-semibold text-red-600" : "text-slate-400"}>
                      {over ? (
                        <>
                          {formatQty(r.excessQuantity)} {r.unit}
                          <span className="block text-xs">{formatMoney(r.excessValue)}</span>
                        </>
                      ) : (
                        "—"
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  );
}
