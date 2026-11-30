import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Card, NoAccess, PageHeader, Table, TableSkeleton, Td, Th } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import type { SalesReturn } from "@/lib/types";

export const metadata: Metadata = { title: "Sales return" };

export default function SalesReturnPage({ params }: PageProps<"/sales/returns/[id]">) {
  return (
    <div className="max-w-5xl space-y-6">
      <Suspense fallback={<Card><TableSkeleton /></Card>}>
        <Content params={params} />
      </Suspense>
    </div>
  );
}

async function Content({ params }: { params: PageProps<"/sales/returns/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="sales returns" />;
  const ret = await erpGetOr404<SalesReturn>(`/api/sales/returns/${encodeURIComponent(id)}`);

  return (
    <>
      <PageHeader
        back={{ href: "/sales/returns", label: "Sales returns" }}
        title={<span className="font-mono">{ret.number}</span>}
        description={
          <>
            <Link href={`/customers/${ret.customerId}`} className="font-medium text-slate-900 hover:text-brand-700">
              {ret.customerName}
            </Link>{" "}
            · From invoice{" "}
            <Link href={`/sales/invoices/${ret.salesInvoiceId}`} className="font-mono font-medium text-brand-600 hover:text-brand-700">
              {ret.invoiceNumber}
            </Link>{" "}
            · {formatDate(ret.returnDate)} · Into {ret.warehouseName}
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
              <Th align="right">GST</Th>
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
        <div className="space-y-1 border-t border-slate-100 px-5 py-3 text-sm text-slate-600">
          {ret.withholdingTaxAmount > 0 && (
            <p>
              Less withholding tax share {formatMoney(ret.withholdingTaxAmount)} (already deducted on the invoice).
            </p>
          )}
          {ret.retentionAmount > 0 && <p>Retention held on the invoice reduced by {formatMoney(ret.retentionAmount)}.</p>}
          <p className="font-semibold text-slate-900">Customer balance reduced by {formatMoney(ret.creditedToCustomer)}.</p>
          <p className="text-xs text-slate-400">
            Recorded {formatDateTime(ret.createdAt)}
            {ret.createdBy && ` by ${ret.createdBy}`}. The goods came back into {ret.warehouseName}.
          </p>
        </div>
      </Card>
    </>
  );
}
