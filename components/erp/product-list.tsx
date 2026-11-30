import Link from "next/link";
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
  Td,
  Th,
} from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch, qs } from "@/lib/erp";
import { formatMoney, formatQty } from "@/lib/format";
import { can, P, writeAccess } from "@/lib/permissions";
import { KIND_LABELS, SELLABLE_KINDS } from "@/lib/product-kind";
import { hrefWith, oneOf, pageParam, param, type SearchParams } from "@/lib/search-params";
import type { CategoryDto, PagedResult, ProductDto, ProductKind } from "@/lib/types";

type Section = "products" | "raw";

/** "show" filter on the Products page. The API can't combine a kind filter with services, so services are their own option. */
const PRODUCT_SHOWS = ["finished", "trading", "services", "all"] as const;

/**
 * Products (finished + trading goods, services on request) and Raw materials share one list.
 * Raw materials are stock items with kind RawMaterial.
 */
export async function ProductList({ section, sp }: { section: Section; sp: SearchParams }) {
  const user = await getAppUser();
  const raw = section === "raw";
  if (!can(user, P.InventoryView)) return <NoAccess what={raw ? "raw materials" : "products"} />;

  const path = raw ? "/raw-materials" : "/products";
  const search = param(sp, "search");
  const categoryId = param(sp, "categoryId");
  const show = raw ? "" : oneOf(sp, "show", PRODUCT_SHOWS);
  const status = oneOf(sp, "status", ["inactive"] as const);
  const page = pageParam(sp);

  let kind: readonly ProductKind[] = [];
  let type: "Stock" | "Service" | undefined;
  if (raw) kind = ["RawMaterial"];
  else if (show === "finished") kind = ["FinishedGood"];
  else if (show === "trading") kind = ["TradingGood"];
  else if (show === "services") type = "Service";
  else if (show === "") kind = SELLABLE_KINDS;

  const [data, categories] = await Promise.all([
    erpFetch<PagedResult<ProductDto>>(
      `/api/products${qs({ search, categoryId, kind, type, isActive: status === "inactive" ? "false" : undefined, page, pageSize: 25 })}`,
    ),
    erpFetch<CategoryDto[]>("/api/categories"),
  ]);
  const write = writeAccess(user, P.InventoryManage);
  const filtered = !!(search || categoryId || show || status);
  const newHref = raw ? "/products/new?kind=RawMaterial" : "/products/new";
  const newLabel = raw ? "New raw material" : "New product";

  return (
    <div className="space-y-6">
      <PageHeader
        title={raw ? "Raw materials" : "Products"}
        description={
          raw
            ? "What you buy and use in production: timber, hardware, polish and so on."
            : "What you make and sell. Raw materials have their own page."
        }
        actions={
          <>
            <BarcodeLookup />
            {write.allowed ? (
              <Link href={newHref} className={buttonClass()}>
                <PlusIcon className="size-4" /> {newLabel}
              </Link>
            ) : (
              <span className={`${buttonClass()} cursor-not-allowed opacity-50`} title={write.reason}>
                <PlusIcon className="size-4" /> {newLabel}
              </span>
            )}
          </>
        }
      />
      <Card bodyClassName="">
        <FilterBar action={path}>
          <FilterSearch defaultValue={search} placeholder="Search name, SKU or barcode…" />
          {!raw && (
            <FilterSelect
              name="show"
              label="Show"
              defaultValue={show}
              options={[
                { value: "", label: "Finished & trading goods" },
                { value: "finished", label: "Finished goods" },
                { value: "trading", label: "Trading goods" },
                { value: "services", label: "Services" },
                { value: "all", label: "Everything (incl. raw materials)" },
              ]}
            />
          )}
          <FilterSelect
            name="categoryId"
            label="Category"
            defaultValue={categoryId}
            options={[{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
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
            title={filtered ? "Nothing matches" : raw ? "No raw materials yet" : "No products yet"}
            description={
              filtered
                ? "Try other filters."
                : raw
                  ? "Add the timber, hardware and other material you buy for production."
                  : "Add your first product to start tracking stock."
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>{raw ? "Material" : "Product"}</Th>
                <Th>Category</Th>
                <Th align="right">Cost</Th>
                {!raw && <Th align="right">Price</Th>}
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
                        {p.type === "Service" ? " · Service" : !raw && p.kind ? ` · ${KIND_LABELS[p.kind]}` : ""}
                        {!p.isActive && " · Inactive"}
                      </p>
                    </Td>
                    <Td className="text-slate-600">{p.categoryName ?? "—"}</Td>
                    <Td align="right">{formatMoney(p.costPrice)}</Td>
                    {!raw && <Td align="right">{formatMoney(p.salePrice)}</Td>}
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
        <Pagination page={data.page} pageSize={data.pageSize} totalCount={data.totalCount} hrefFor={(n) => hrefWith(path, sp, { page: String(n) })} />
      </Card>
    </div>
  );
}
