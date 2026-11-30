import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProductForm } from "@/components/erp/product-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser, getSubscription } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import { oneOf } from "@/lib/search-params";
import { PRODUCT_KINDS, type CategoryDto, type UnitDto } from "@/lib/types";

export const metadata: Metadata = { title: "New product" };

export default function NewProductPage({ searchParams }: PageProps<"/products/new">) {
  return (
    <div className="max-w-4xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/products/new">["searchParams"] }) {
  const kind = oneOf(await searchParams, "kind", PRODUCT_KINDS) || undefined;
  const raw = kind === "RawMaterial";
  const header = (
    <PageHeader
      title={raw ? "New raw material" : "New product"}
      back={raw ? { href: "/raw-materials", label: "Raw materials" } : { href: "/products", label: "Products" }}
    />
  );
  return (
    <>
      {header}
      <Form defaultKind={kind} />
    </>
  );
}

async function Form({ defaultKind }: { defaultKind?: (typeof PRODUCT_KINDS)[number] }) {
  const user = await getAppUser();
  if (!can(user, P.InventoryView)) return <NoAccess what="products" />;
  const [categories, units, subscription] = await Promise.all([
    erpFetch<CategoryDto[]>("/api/categories"),
    erpFetch<UnitDto[]>("/api/units"),
    getSubscription(),
  ]);
  const write = writeAccess(user, P.InventoryManage);
  const usage = subscription.usage.find((u) => u.resource === "Products");
  const atLimit = usage?.limit != null && usage.used >= usage.limit;

  if (units.length === 0) {
    return (
      <Card>
        <p className="text-sm text-slate-600">
          Add a unit of measure first (e.g. Piece).{" "}
          <Link href="/catalog" className="font-semibold text-brand-600">Go to categories & units</Link>
        </p>
      </Card>
    );
  }

  return (
    <Card>
      <ProductForm
        defaultKind={defaultKind}
        categories={categories}
        units={units}
        disabledReason={
          !write.allowed
            ? write.reason
            : atLimit
              ? `Your ${subscription.plan} plan allows ${usage?.limit} products. Upgrade your plan to add more.`
              : undefined
        }
      />
    </Card>
  );
}
