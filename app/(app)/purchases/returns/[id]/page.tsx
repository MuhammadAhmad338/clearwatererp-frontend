import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PrintLink } from "@/components/print/print-link";
import { Card, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import type { PurchaseReturn } from "@/lib/types";

export const metadata: Metadata = { title: "Purchase return" };

export default function ReturnPage({ params }: PageProps<"/purchases/returns/[id]">) {
  return (
    <div className="max-w-5xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/purchases/returns/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="purchase returns" />;
  const ret = await erpGetOr404<PurchaseReturn>(`/api/purchases/returns/${encodeURIComponent(id)}`);

  return (
    <>
      <PageHeader
        back={{ href: "/purchases/returns", label: "Purchase returns" }}
        title={<span className="font-mono">{ret.number}</span>}
        actions={<PrintLink href={`/print/purchase-returns/${ret.id}`} />}
        description={
          <>
            <Link href={`/suppliers/${ret.supplierId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {ret.supplierName}
            </Link>{" "}
            · From bill{" "}
            <Link href={`/purchases/bills/${ret.purchaseBillId}`} className="font-mono font-medium text-brand-600 hover:text-brand-700">
              {ret.billNumber}
            </Link>{" "}
            · {formatDate(ret.returnDate)}
          </>
        }
      />
      <Card>
        <p className="text-sm text-slate-500">Reason</p>
        <p className="mt-0.5">{ret.reason}</p>
      </Card>
      <Card bodyClassName="">
        <Table>
          <thead>
            <tr>
              <Th>Product</Th>
              <Th align="right">Quantity</Th>
              <Th align="right">Net</Th>
              <Th align="right">Tax</Th>
              <Th align="right">Total</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {ret.lines.map((l) => (
              <tr key={l.id}>
                <Td>
                  <Link href={`/products/${l.productId}`} className="font-medium text-slate-900 hover:text-brand-700">
                    {l.productName}
                  </Link>
                  <p className="font-mono text-xs text-slate-500">{l.sku}</p>
                </Td>
                <Td align="right">{formatQty(l.quantity)}</Td>
                <Td align="right">{formatMoney(l.netAmount)}</Td>
                <Td align="right">{formatMoney(l.taxAmount)}</Td>
                <Td align="right" className="font-medium">
                  {formatMoney(l.lineTotal)}
                </Td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
            <tr>
              <Td>Total</Td>
              <Td />
              <Td align="right">{formatMoney(ret.subTotal)}</Td>
              <Td align="right">{formatMoney(ret.taxTotal)}</Td>
              <Td align="right">{formatMoney(ret.total)}</Td>
            </tr>
          </tfoot>
        </Table>
        <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-400">
          Recorded {formatDateTime(ret.createdAt)}
          {ret.createdBy && ` by ${ret.createdBy}`}. The stock left the warehouse and the supplier balance went down by{" "}
          {formatMoney(ret.total)}.
        </p>
      </Card>
    </>
  );
}
