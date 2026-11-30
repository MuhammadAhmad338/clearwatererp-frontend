import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductList } from "@/components/erp/product-list";
import { Card, TableSkeleton } from "@/components/ui/page";

export const metadata: Metadata = { title: "Products" };

export default function ProductsPage({ searchParams }: PageProps<"/products">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/products">["searchParams"] }) {
  return <ProductList section="products" sp={await searchParams} />;
}
