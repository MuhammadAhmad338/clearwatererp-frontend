import type { Metadata } from "next";
import { Suspense } from "react";
import { PrintInfo, PrintNotes, PrintParty, PrintSheet, PrintSkeleton, PrintTable, PrintTd, PrintTotals } from "@/components/print/print-sheet";
import { PrintToolbar } from "@/components/print/print-toolbar";
import { NoAccess } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import { getCompanyName, getPartyForPrint, partyLines } from "@/lib/print";
import type { SalesInvoice } from "@/lib/types";

export const metadata: Metadata = { title: "Print invoice" };

export default function PrintSalesInvoicePage({ params }: PageProps<"/print/sales-invoices/[id]">) {
  return (
    <Suspense fallback={<PrintSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/print/sales-invoices/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="invoices" />;
  const invoice = await erpGetOr404<SalesInvoice>(`/api/sales/invoices/${encodeURIComponent(id)}`);
  const [company, customer] = await Promise.all([getCompanyName(), getPartyForPrint(user, "customers", invoice.customerId)]);

  const stamp =
    invoice.status === "Draft"
      ? ({ text: "DRAFT · NOT POSTED", tone: "gray" } as const)
      : invoice.status === "Voided"
        ? ({ text: "VOIDED", tone: "red" } as const)
        : undefined;
  const label = invoice.number ?? "Draft invoice";
  const hasTax = invoice.taxTotal > 0;
  const customerLines = customer
    ? partyLines(customer)
    : [invoice.customerTaxNumber && `Tax no: ${invoice.customerTaxNumber}`];

  return (
    <>
      <PrintToolbar fileName={`${label} - ${invoice.customerName}`} backHref={`/sales/invoices/${invoice.id}`} />
      <PrintSheet companyName={company} title={hasTax ? "Sales tax invoice" : "Invoice"} number={invoice.number} stamp={stamp}>
        <PrintInfo
          left={<PrintParty heading="Bill to" name={invoice.customerName} code={invoice.customerCode} lines={customerLines} />}
          right={[
            { label: "Invoice date", value: formatDate(invoice.invoiceDate) },
            { label: "Due date", value: formatDate(invoice.dueDate) },
            ...(invoice.customerReference ? [{ label: "Your reference", value: invoice.customerReference }] : []),
            ...(invoice.salesOrderNumber ? [{ label: "Sales order", value: <span className="font-mono">{invoice.salesOrderNumber}</span> }] : []),
          ]}
        />
        <PrintTable
          head={[
            { label: "#" },
            { label: "Item" },
            { label: "Qty", right: true },
            { label: "Rate", right: true },
            { label: "Disc", right: true },
            { label: "Value excl. tax", right: true },
            { label: "GST", right: true },
            { label: "Amount", right: true },
          ]}
        >
          {invoice.lines.map((l) => (
            <tr key={l.id}>
              <PrintTd className="text-slate-500">{l.lineNumber}</PrintTd>
              <PrintTd>
                <p className="font-medium">{l.productName}</p>
                <p className="font-mono text-[11px] text-slate-500">
                  {l.sku}
                  {l.deliveryChallanNumber && <span className="ml-2 font-sans">DC {l.deliveryChallanNumber}</span>}
                  {l.returnedQuantity > 0 && <span className="ml-2 font-sans text-amber-700">{formatQty(l.returnedQuantity)} returned</span>}
                </p>
              </PrintTd>
              <PrintTd right>
                {formatQty(l.quantity)} {l.unit}
              </PrintTd>
              <PrintTd right>{formatMoney(l.unitPrice)}</PrintTd>
              <PrintTd right>{l.discountPercent ? `${l.discountPercent}%` : "—"}</PrintTd>
              <PrintTd right>{formatMoney(l.netAmount)}</PrintTd>
              <PrintTd right>
                {formatMoney(l.taxAmount)}
                {l.taxPercent ? <span className="block text-[11px] text-slate-500">{l.taxPercent}%</span> : null}
              </PrintTd>
              <PrintTd right className="font-medium">
                {formatMoney(l.lineTotal)}
              </PrintTd>
            </tr>
          ))}
        </PrintTable>
        <PrintTotals
          rows={[
            { label: "Subtotal", value: invoice.subTotal },
            ...(invoice.discountTotal ? [{ label: "Discount", value: invoice.discountTotal, negative: true }] : []),
            { label: "Sales tax (GST)", value: invoice.taxTotal },
            { label: "Invoice total", value: invoice.total, strong: true },
            ...(invoice.withholdingTaxAmount
              ? [{ label: `Less income tax withheld (${invoice.withholdingTaxPercent}%)`, value: invoice.withholdingTaxAmount, negative: true }]
              : []),
            ...(invoice.retentionAmount
              ? [{ label: `Less retention (${invoice.retentionPercent}%)`, value: invoice.retentionAmount, negative: true }]
              : []),
            ...(invoice.withholdingTaxAmount || invoice.retentionAmount
              ? [{ label: "Net payable now", value: invoice.netReceivable, strong: true }]
              : []),
          ]}
        />
        <PrintNotes
          notes={invoice.notes}
          footer={
            <>
              {invoice.status === "Voided" && (
                <p className="mb-1 font-semibold text-red-600">
                  Voided {formatDateTime(invoice.voidedAt)}
                  {invoice.voidReason && `: ${invoice.voidReason}`}
                </p>
              )}
              {invoice.retentionAmount > 0 && (
                <p className="mb-1">
                  Retention of {formatMoney(invoice.retentionAmount)} is payable
                  {invoice.retentionDueDate ? ` on ${formatDate(invoice.retentionDueDate)}` : " on completion of the contract"}.
                </p>
              )}
              This is a computer-generated invoice.
            </>
          }
        />
        <div className="grid grid-cols-2 gap-16 pt-10 text-center text-[12px] text-slate-600 break-inside-avoid">
          <div className="border-t border-slate-400 pt-1">Received by</div>
          <div className="border-t border-slate-400 pt-1">For {company}</div>
        </div>
      </PrintSheet>
    </>
  );
}
