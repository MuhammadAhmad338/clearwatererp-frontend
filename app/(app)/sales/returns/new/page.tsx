import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SalesReturnForm } from "@/components/erp/sales/sales-return-form";
import { Card, NoAccess, PageHeader, TableSkeleton } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { can, P, writeAccess } from "@/lib/permissions";
import { getWarehouses } from "@/lib/sales";
import { param } from "@/lib/search-params";
import type { SalesInvoice } from "@/lib/types";

export const metadata: Metadata = { title: "Return items" };

export default function NewSalesReturnPage({ searchParams }: PageProps<"/sales/returns/new">) {
  return (
    <div className="max-w-5xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/sales/returns/new">["searchParams"] }) {
  const sp = await searchParams;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="sales returns" />;

  const invoiceId = param(sp, "invoiceId");
  if (!invoiceId) {
    return (
      <>
        <PageHeader title="Return items" back={{ href: "/sales/returns", label: "Sales returns" }} />
        <Card>
          <p className="text-sm text-slate-600">
            Returns are made against a posted invoice. Open the invoice and choose “Return items”.{" "}
            <Link href="/sales/invoices?status=Posted" className="font-semibold text-brand-600">
              Find an invoice
            </Link>
          </p>
        </Card>
      </>
    );
  }

  const [invoice, warehouses] = await Promise.all([
    erpGetOr404<SalesInvoice>(`/api/sales/invoices/${encodeURIComponent(invoiceId)}`),
    getWarehouses(),
  ]);
  if (invoice.status !== "Posted") redirect(`/sales/invoices/${invoice.id}`);
  const write = writeAccess(user, P.SalesPost);

  return (
    <>
      <PageHeader
        title={`Return items from ${invoice.number}`}
        description={invoice.customerName}
        back={{ href: `/sales/invoices/${invoice.id}`, label: invoice.number ?? "Invoice" }}
      />
      <Card>
        <SalesReturnForm invoice={invoice} warehouses={warehouses} disabledReason={write.allowed ? undefined : write.reason} />
      </Card>
    </>
  );
}
