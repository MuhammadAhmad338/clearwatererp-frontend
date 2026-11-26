import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ReturnForm } from "@/components/erp/purchasing/return-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import { param } from "@/lib/search-params";
import type { PurchaseBill } from "@/lib/types";

export const metadata: Metadata = { title: "Return items" };

export default function NewReturnPage({ searchParams }: PageProps<"/purchases/returns/new">) {
  return (
    <div className="max-w-5xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/purchases/returns/new">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="purchase returns" />;

  const billId = param(sp, "billId");
  if (!billId) {
    return (
      <>
        <PageHeader title="Return items" back={{ href: "/purchases/returns", label: "Purchase returns" }} />
        <Card>
          <p className="text-sm text-slate-600">
            Returns are made against a posted bill. Open the bill and choose “Return items”.{" "}
            <Link href="/purchases/bills?status=Posted" className="font-semibold text-brand-600">
              Find a bill
            </Link>
          </p>
        </Card>
      </>
    );
  }

  const bill = await erpGetOr404<PurchaseBill>(`/api/purchases/bills/${encodeURIComponent(billId)}`);
  if (bill.status !== "Posted") redirect(`/purchases/bills/${bill.id}`);
  const write = writeAccess(user, P.PurchasesPost);

  return (
    <>
      <PageHeader
        title={`Return items from ${bill.number}`}
        description={`${bill.supplierName}${bill.supplierInvoiceNumber ? ` · Invoice ${bill.supplierInvoiceNumber}` : ""}`}
        back={{ href: `/purchases/bills/${bill.id}`, label: bill.number ?? "Bill" }}
      />
      <Card>
        <ReturnForm bill={bill} disabledReason={write.allowed ? undefined : write.reason} />
      </Card>
    </>
  );
}
