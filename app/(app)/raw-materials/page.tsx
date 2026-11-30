import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductList } from "@/components/erp/product-list";
import { Card, TableSkeleton } from "@/components/ui/page";

export const metadata: Metadata = { title: "Raw materials" };

export default function RawMaterialsPage({ searchParams }: PageProps<"/raw-materials">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/raw-materials">["searchParams"] }) {
  return <ProductList section="raw" sp={await searchParams} />;
}
