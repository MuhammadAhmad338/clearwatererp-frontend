import type { Metadata } from "next";
import { Suspense } from "react";
import { PartyNew } from "@/components/erp/party/party-new";
import { Card, PageHeader, TableSkeleton } from "@/components/ui/page";
import { PARTY } from "@/lib/party";

export const metadata: Metadata = { title: "New customer" };

export default function Page() {
  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader title="New customer" back={{ href: "/customers", label: "Customers" }} />
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <PartyNew cfg={PARTY.customers} />
      </Suspense>
    </div>
  );
}
