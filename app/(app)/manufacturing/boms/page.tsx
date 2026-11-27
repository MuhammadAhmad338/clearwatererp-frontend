import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PlanUpgrade } from "@/components/erp/manufacturing/plan-upgrade";
import { PlusIcon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button-class";
import {
  Badge,
  Card,
  EmptyState,
  FilterBar,
  FilterCheckbox,
  FilterSearch,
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
import { formatQty } from "@/lib/format";
import { can, hasFeature, P, writeAccess } from "@/lib/permissions";
import { hrefWith, pageParam, param, type SearchParams } from "@/lib/search-params";
import type { BomSummary, PagedResult } from "@/lib/types";

export const metadata: Metadata = { title: "Bills of materials" };

export default function BomsPage({ searchParams }: PageProps<"/manufacturing/boms">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Boms searchParams={searchParams} />
    </Suspense>
  );
}

async function Boms({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!hasFeature(user, "Manufacturing")) return <PlanUpgrade module="Manufacturing" />;
  if (!can(user, P.ManufacturingView)) return <NoAccess what="bills of materials" />;

  const search = param(sp, "search");
  const inactive = param(sp, "inactive") === "true";
  const page = pageParam(sp);
  const data = await erpFetch<PagedResult<BomSummary>>(
    `/api/manufacturing/boms${qs({ search, isActive: inactive ? "false" : undefined, page, pageSize: 25 })}`,
  );
  const write = writeAccess(user, P.ManufacturingManage);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bills of materials"
        description="Recipes: what goes into one finished product (wood, ply, hardware, polish), with the normal wastage for each."
        actions={
          write.allowed ? (
            <Link href="/manufacturing/boms/new" className={buttonClass()}>
              <PlusIcon className="size-4" /> New BOM
            </Link>
          ) : (
            <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
              <PlusIcon className="size-4" /> New BOM
            </span>
          )
        }
      />
      <Card bodyClassName="">
        <FilterBar action="/manufacturing/boms">
          <FilterSearch defaultValue={search} placeholder="Code, name or product…" />
          <FilterCheckbox name="inactive" label="Show inactive" defaultChecked={inactive} />
        </FilterBar>
        {data.items.length === 0 ? (
          <EmptyState
            title={search || inactive ? "No BOMs match" : "No bills of materials yet"}
            description={search || inactive ? "Try another search." : "Create one for each product you make, e.g. “Standard Army Single Bed”."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>BOM</Th>
                <Th>Makes</Th>
                <Th align="right">Components</Th>
                <Th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50/60">
                  <Td>
                    <Link href={`/manufacturing/boms/${b.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                      {b.name}
                    </Link>
                    <p className="font-mono text-xs text-slate-500">{b.code}</p>
                  </Td>
                  <Td>
                    <Link href={`/products/${b.productId}`} className="text-slate-900 hover:text-brand-700">
                      {b.productName}
                    </Link>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{b.productSku}</span>
                      {b.outputQuantity !== 1 && <> · per {formatQty(b.outputQuantity)}</>}
                    </p>
                  </Td>
                  <Td align="right">{b.lineCount}</Td>
                  <Td align="right">
                    {b.isDefault && <Badge tone="blue">Default</Badge>} {!b.isActive && <Badge tone="gray">Inactive</Badge>}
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
          hrefFor={(n) => hrefWith("/manufacturing/boms", sp, { page: String(n) })}
        />
      </Card>
    </div>
  );
}
