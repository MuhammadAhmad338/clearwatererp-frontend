import type { Metadata } from "next";
import { Suspense } from "react";
import { StockDocumentForm } from "@/components/erp/stock-document-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpFetch } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import type { WarehouseDto } from "@/lib/types";

export const metadata: Metadata = { title: "Transfer stock" };

export default function TransferStockPage() {
  return (
    <div className="max-w-5xl space-y-6">
      <PageHeader title="Transfer stock" description="Move stock from one warehouse to another." back={{ href: "/stock", label: "Stock" }} />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const user = await getAppUser();
  if (!can(user, P.StockTransfer)) return <NoAccess what="stock transfers" />;
  const warehouses = await erpFetch<WarehouseDto[]>("/api/warehouses");
  const write = writeAccess(user, P.StockTransfer);
  return (
    <Card>
      <StockDocumentForm mode="transfer" warehouses={warehouses} disabledReason={write.allowed ? undefined : write.reason} />
    </Card>
  );
}
