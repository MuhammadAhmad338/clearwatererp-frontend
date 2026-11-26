import type { Metadata } from "next";
import { Suspense } from "react";
import { PartyList } from "@/components/erp/party/party-list";
import { Card, TableSkeleton } from "@/components/ui/page";
import { PARTY } from "@/lib/party";

export const metadata: Metadata = { title: "Customers" };

export default function Page({ searchParams }: PageProps<"/customers">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <PartyList cfg={PARTY.customers} searchParams={searchParams} />
    </Suspense>
  );
}
