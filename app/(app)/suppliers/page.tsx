import type { Metadata } from "next";
import { Suspense } from "react";
import { PartyList } from "@/components/erp/party/party-list";
import { Card, TableSkeleton } from "@/components/ui/page";
import { PARTY } from "@/lib/party";

export const metadata: Metadata = { title: "Suppliers" };

export default function Page({ searchParams }: PageProps<"/suppliers">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <PartyList cfg={PARTY.suppliers} searchParams={searchParams} />
    </Suspense>
  );
}
