import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BarcodeLookup } from "@/components/erp/barcode-lookup";
import { PlusIcon } from "@/components/icons";
import { buttonClass } from "@/components/ui/button-class";
import {
  Badge,
  Card,
  EmptyState,
  FilterBar,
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
import { formatMoney, formatQty } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import { hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import type { CategoryDto, PagedResult, ProductDto } from "@/lib/types";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Products searchParams={searchParams} />
    </Suspense>
  );
}

async function Products({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.InventoryView)) return <NoAccess what="products" />;

  const search = param(sp, "search");
  const categoryId = param(sp, "categoryId");
  const type = oneOf(sp, "type", ["Stock", "Service"] as const);
  const status = oneOf(sp, "status", ["inactive"] as const);
  const page = pageParam(sp);

  const [data, categories] = await Promise.all([
    erpFetch<PagedResult<ProductDto>>(
      `/api/products${qs({ search, categoryId, type, isActive: status === "inactive" ? "false" : undefined, page, pageSize: 25 })}`,
    ),
    erpFetch<CategoryDto[]>("/api/categories"),
  ]);
  const write = writeAccess(user, P.InventoryManage);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        description="Everything you buy, stock and sell."
        actions={
          <>
            <BarcodeLookup />
            {write.allowed ? (
              <Link href="/products/new" className={buttonClass()}>
                <PlusIcon className="size-4" /> New product
              </Link>
            ) : (
              <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
                <PlusIcon className="size-4" /> New product
              </span>
            )}
          </>
        }
      />
      <Card bodyClassName="">
        <FilterBar action="/products">
          <FilterSearch defaultValue={search} placeholder="Search name, SKU or barcode…" />
          <FilterSelect
            name="categoryId"
            label="Category"
            defaultValue={categoryId}
            options={[{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
          />
          <FilterSelect
            name="type"
            label="Type"
            defaultValue={type}
            options={[
              { value: "", label: "All types" },
              { value: "Stock", label: "Stock items" },
              { value: "Service", label: "Services" },
            ]}
          />
          <FilterSelect
            name="status"
            label="Status"
            defaultValue={status}
            options={[
              { value: "", label: "Active" },
              { value: "inactive", label: "Inactive" },
            ]}
          />
        </FilterBar>

        {data.items.length === 0 ? (
          <EmptyState
            title={search || categoryId || type || status ? "No products match" : "No products yet"}
            description={search || categoryId || type || status ? "Try other filters." : "Add your first product to start tracking stock."}
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th>Category</Th>
                <Th align="right">Cost</Th>
                <Th align="right">Price</Th>
                <Th align="right">On hand</Th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.items.map((p) => {
                const low = p.type === "Stock" && p.reorderLevel > 0 && p.onHand <= p.reorderLevel;
                return (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <Td>
                      <Link href={`/products/${p.id}`} className="font-medium text-slate-900 hover:text-brand-700">
                        {p.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        <span className="font-mono">{p.sku}</span>
                        {p.barcode && ` · ${p.barcode}`}
                        {p.type === "Service" && " · Service"}
                        {!p.isActive && " · Inactive"}
                      </p>
                    </Td>
                    <Td className="text-slate-600">{p.categoryName ?? "—"}</Td>
                    <Td align="right">{formatMoney(p.costPrice)}</Td>
                    <Td align="right">{formatMoney(p.salePrice)}</Td>
                    <Td align="right">
                      {p.type === "Service" ? (
                        <span className="text-slate-400">—</span>
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          {low && <Badge tone="amber">Low</Badge>}
                          <span className={low ? "font-semibold text-amber-700" : ""}>
                            {formatQty(p.onHand)} {p.unitSymbol}
                          </span>
                        </span>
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
          hrefFor={(p) => hrefWith("/products", sp, { page: String(p) })}
        />
      </Card>
    </div>
  );
}
