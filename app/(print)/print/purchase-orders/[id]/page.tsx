import type { Metadata } from "next";
import { Suspense } from "react";
import { PrintInfo, PrintNotes, PrintParty, PrintSheet, PrintSkeleton, PrintTable, PrintTd, PrintTotals } from "@/components/print/print-sheet";
import { PrintToolbar } from "@/components/print/print-toolbar";
import { NoAccess } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatMoney, formatQty, humanize } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import { getCompanyName, getPartyForPrint, partyLines } from "@/lib/print";
import type { PurchaseOrder } from "@/lib/types";

export const metadata: Metadata = { title: "Print purchase order" };

export default function PrintOrderPage({ params }: PageProps<"/print/purchase-orders/[id]">) {
  return (
    <Suspense fallback={<PrintSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/print/purchase-orders/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.PurchasesView)) return <NoAccess what="purchase orders" />;
  const order = await erpGetOr404<PurchaseOrder>(`/api/purchases/orders/${encodeURIComponent(id)}`);
  const [company, supplier] = await Promise.all([getCompanyName(), getPartyForPrint(user, "suppliers", order.supplierId)]);

  const stamp =
    order.status === "Draft"
      ? ({ text: "DRAFT", tone: "gray" } as const)
      : order.status === "Cancelled"
        ? ({ text: "CANCELLED", tone: "red" } as const)
        : undefined;

  return (
    <>
      <PrintToolbar fileName={`${order.number} - ${order.supplierName}`} backHref={`/purchases/orders/${order.id}`} />
      <PrintSheet companyName={company} title="Purchase order" number={order.number} stamp={stamp}>
        <PrintInfo
          left={<PrintParty heading="Supplier" name={order.supplierName} code={order.supplierCode} lines={partyLines(supplier)} />}
          right={[
            { label: "Order date", value: formatDate(order.orderDate) },
            ...(order.expectedDate ? [{ label: "Expected delivery", value: formatDate(order.expectedDate) }] : []),
            { label: "Deliver to", value: order.warehouseName },
            ...(supplier?.paymentTermsDays ? [{ label: "Payment terms", value: `${supplier.paymentTermsDays} days` }] : []),
            { label: "Status", value: humanize(order.status) },
          ]}
        />
        <PrintTable
          head={[
            { label: "#" },
            { label: "Item" },
            { label: "Qty", right: true },
            { label: "Unit cost", right: true },
            { label: "Disc", right: true },
            { label: "Tax", right: true },
            { label: "Amount", right: true },
          ]}
        >
          {order.lines.map((l) => (
            <tr key={l.id}>
              <PrintTd className="text-slate-500">{l.lineNumber}</PrintTd>
              <PrintTd>
                <p className="font-medium">{l.productName}</p>
                <p className="font-mono text-[11px] text-slate-500">{l.sku}</p>
              </PrintTd>
              <PrintTd right>
                {formatQty(l.quantity)} {l.unit}
              </PrintTd>
              <PrintTd right>{formatMoney(l.unitCost)}</PrintTd>
              <PrintTd right>{l.discountPercent ? `${l.discountPercent}%` : "—"}</PrintTd>
              <PrintTd right>{l.taxPercent ? `${l.taxPercent}%` : "—"}</PrintTd>
              <PrintTd right className="font-medium">
                {formatMoney(l.lineTotal)}
              </PrintTd>
            </tr>
          ))}
        </PrintTable>
        <PrintTotals
          rows={[
            { label: "Subtotal", value: order.subTotal },
            ...(order.discountTotal ? [{ label: "Discount", value: order.discountTotal, negative: true }] : []),
            { label: "Tax", value: order.taxTotal },
            { label: "Total", value: order.total, strong: true },
          ]}
        />
        <PrintNotes
          notes={order.notes}
          footer={
            <>
              Please quote <span className="font-mono font-semibold">{order.number}</span> on your delivery note and invoice. Created{" "}
              {formatDateTime(order.createdAt)}
              {order.createdBy && ` by ${order.createdBy}`}.
            </>
          }
        />
      </PrintSheet>
    </>
  );
}
