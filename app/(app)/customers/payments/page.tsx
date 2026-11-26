import type { Metadata } from "next";
import { Suspense } from "react";
import { PartyPayments } from "@/components/erp/party/party-payments";
import { Card, TableSkeleton } from "@/components/ui/page";
import { PARTY } from "@/lib/party";

export const metadata: Metadata = { title: PARTY.customers.paymentsTitle };

export default function Page({ searchParams }: PageProps<"/customers/payments">) {
  return (
    <Suspense fallback={<Card><TableSkeleton /></Card>}>
      <PartyPayments cfg={PARTY.customers} searchParams={searchParams} />
    </Suspense>
  );
}
