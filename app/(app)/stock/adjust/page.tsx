import type { Metadata } from "next";
import { Suspense } from "react";
import { StockDocumentForm } from "@/components/erp/stock-document-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import { param } from "@/lib/search-params";
import type { WarehouseDto } from "@/lib/types";

export const metadata: Metadata = { title: "Adjust stock" };

export default function AdjustStockPage({ searchParams }: PageProps<"/stock/adjust">) {
  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title="Adjust stock"
        description="Record opening stock, or correct quantities after a count, damage or loss. Every line is kept in the stock ledger."
        back={{ href: "/stock", label: "Stock" }}
      />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/stock/adjust">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.StockAdjust)) return <NoAccess what="stock adjustments" />;
  const warehouses = await erpFetch<WarehouseDto[]>("/api/warehouses");
  const write = writeAccess(user, P.StockAdjust);
  return (
    <Card>
      <StockDocumentForm
        mode="adjust"
        warehouses={warehouses}
        defaultOpening={param(sp, "opening") === "1"}
        disabledReason={write.allowed ? undefined : write.reason}
      />
    </Card>
  );
}
