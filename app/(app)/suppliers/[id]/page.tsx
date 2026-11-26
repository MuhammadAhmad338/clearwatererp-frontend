import type { Metadata } from "next";
import { Suspense } from "react";
import { PartyDetail } from "@/components/erp/party/party-detail";
import { Card, TableSkeleton } from "@/components/ui/page";
import { PARTY } from "@/lib/party";

export const metadata: Metadata = { title: "Supplier" };

export default function Page({ params, searchParams }: PageProps<"/suppliers/[id]">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <PartyDetail cfg={PARTY.suppliers} params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
