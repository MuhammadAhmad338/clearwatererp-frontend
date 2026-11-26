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
import type { PurchaseBill } from "@/lib/types";

export const metadata: Metadata = { title: "Print bill" };

export default function PrintBillPage({ params }: PageProps<"/print/bills/[id]">) {
  return (
    <Suspense fallback={<PrintSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/print/bills/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="bills" />;
  const bill = await erpGetOr404<PurchaseBill>(`/api/purchases/bills/${encodeURIComponent(id)}`);
  const [company, supplier] = await Promise.all([getCompanyName(), getPartyForPrint(user, "suppliers", bill.supplierId)]);

  const stamp =
    bill.status === "Draft"
      ? ({ text: "DRAFT · NOT POSTED", tone: "gray" } as const)
      : bill.status === "Voided"
        ? ({ text: "VOIDED", tone: "red" } as const)
        : undefined;
  const label = bill.number ?? "Draft bill";

  return (
    <>
      <PrintToolbar fileName={`${label} - ${bill.supplierName}`} backHref={`/purchases/bills/${bill.id}`} />
      <PrintSheet companyName={company} title="Purchase bill" number={bill.number} stamp={stamp}>
        <PrintInfo
          left={<PrintParty heading="Supplier" name={bill.supplierName} code={bill.supplierCode} lines={partyLines(supplier)} />}
          right={[
            ...(bill.supplierInvoiceNumber ? [{ label: "Supplier invoice", value: bill.supplierInvoiceNumber }] : []),
            { label: "Bill date", value: formatDate(bill.billDate) },
            { label: "Due date", value: formatDate(bill.dueDate) },
            ...(bill.purchaseOrderNumber ? [{ label: "Purchase order", value: <span className="font-mono">{bill.purchaseOrderNumber}</span> }] : []),
            { label: "Received into", value: bill.warehouseName },
          ]}
        />
        <PrintTable
          head={[
            { label: "#" },
            { label: "Item" },
            { label: "Qty", right: true },
            { label: "Unit cost", right: true },
            { label: "Disc", right: true },
            { label: "Net", right: true },
            { label: "Tax", right: true },
            { label: "Amount", right: true },
          ]}
        >
          {bill.lines.map((l) => (
            <tr key={l.id}>
              <PrintTd className="text-slate-500">{l.lineNumber}</PrintTd>
              <PrintTd>
                <p className="font-medium">
                  {l.productName}
                  {l.productType === "Service" && <span className="ml-1 text-[11px] font-normal text-slate-500">(service)</span>}
                </p>
                <p className="font-mono text-[11px] text-slate-500">
                  {l.sku}
                  {l.returnedQuantity > 0 && <span className="ml-2 font-sans text-amber-700">{formatQty(l.returnedQuantity)} returned</span>}
                </p>
              </PrintTd>
              <PrintTd right>
                {formatQty(l.quantity)} {l.unit}
              </PrintTd>
              <PrintTd right>{formatMoney(l.unitCost)}</PrintTd>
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
            { label: "Subtotal", value: bill.subTotal },
            ...(bill.discountTotal ? [{ label: "Discount", value: bill.discountTotal, negative: true }] : []),
            { label: "Tax", value: bill.taxTotal },
            { label: "Total", value: bill.total, strong: true },
            ...(bill.returnedTotal ? [{ label: "Less returns", value: bill.returnedTotal, negative: true }] : []),
            ...(bill.returnedTotal ? [{ label: "Net payable", value: bill.total - bill.returnedTotal, strong: true }] : []),
          ]}
        />
        <PrintNotes
          notes={bill.notes}
          footer={
            <>
              {bill.status === "Voided" && (
                <p className="mb-1 font-semibold text-red-600">
                  Voided {formatDateTime(bill.voidedAt)}
                  {bill.voidReason && `: ${bill.voidReason}`}
                </p>
              )}
              Entered {formatDateTime(bill.createdAt)}
              {bill.createdBy && ` by ${bill.createdBy}`}
              {bill.postedAt && ` · Posted ${formatDateTime(bill.postedAt)}`}.
            </>
          }
        />
      </PrintSheet>
    </>
  );
}
