import type { Metadata } from "next";
import { Suspense } from "react";
import { PrintInfo, PrintNotes, PrintParty, PrintSheet, PrintSkeleton, PrintTable, PrintTd } from "@/components/print/print-sheet";
import { PrintToolbar } from "@/components/print/print-toolbar";
import { NoAccess } from "@/components/ui/page";
import { getAppUser } from "@/lib/auth";
import { erpGetOr404 } from "@/lib/erp";
import { formatDate, formatDateTime, formatQty } from "@/lib/format";
import { can, P } from "@/lib/permissions";
import { getCompanyName, getPartyForPrint, partyLines } from "@/lib/print";
import type { DeliveryChallan } from "@/lib/types";

export const metadata: Metadata = { title: "Print delivery challan" };

/** Delivery challan / gate pass: what left the warehouse, with signature boxes. No prices. */
export default function PrintChallanPage({ params }: PageProps<"/print/challans/[id]">) {
  return (
    <Suspense fallback={<PrintSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/print/challans/[id]">["params"] }) {
  const { id } = await params;
  const user = await getAppUser();
  if (!can(user, P.SalesView)) return <NoAccess what="delivery challans" />;
  const challan = await erpGetOr404<DeliveryChallan>(`/api/sales/challans/${encodeURIComponent(id)}`);
  const [company, customer] = await Promise.all([getCompanyName(), getPartyForPrint(user, "customers", challan.customerId)]);

  const stamp =
    challan.status === "Draft"
      ? ({ text: "DRAFT · NOT DISPATCHED", tone: "gray" } as const)
      : challan.status === "Voided"
        ? ({ text: "VOIDED", tone: "red" } as const)
        : undefined;
  const label = challan.number ?? "Draft challan";
  const total = challan.lines.reduce((sum, l) => sum + l.quantity, 0);
  const lines = partyLines(customer).filter((l) => l !== customer?.address);

  return (
    <>
      <PrintToolbar fileName={`${label} - ${challan.customerName}`} backHref={`/sales/challans/${challan.id}`} />
      <PrintSheet companyName={company} title="Delivery challan / Gate pass" number={challan.number} stamp={stamp}>
        <PrintInfo
          left={
            <PrintParty
              heading="Deliver to"
              name={challan.customerName}
              code={challan.customerCode}
              lines={[challan.deliveryAddress ?? customer?.address, ...lines]}
            />
          }
          right={[
            { label: "Date", value: formatDate(challan.challanDate) },
            ...(challan.salesOrderNumber ? [{ label: "Sales order", value: <span className="font-mono">{challan.salesOrderNumber}</span> }] : []),
            ...(challan.customerReference ? [{ label: "Your reference", value: challan.customerReference }] : []),
            { label: "From", value: challan.warehouseName },
            { label: "Vehicle no.", value: challan.vehicleNumber ?? "—" },
            { label: "Driver", value: challan.driverName ?? "—" },
          ]}
        />
        <PrintTable head={[{ label: "#" }, { label: "Item" }, { label: "Code" }, { label: "Quantity", right: true }]}>
          {challan.lines.map((l) => (
            <tr key={l.id}>
              <PrintTd className="text-slate-500">{l.lineNumber}</PrintTd>
              <PrintTd className="font-medium">{l.productName}</PrintTd>
              <PrintTd className="font-mono text-[11px] text-slate-500">{l.sku}</PrintTd>
              <PrintTd right className="font-semibold">
                {formatQty(l.quantity)} {l.unit}
              </PrintTd>
            </tr>
          ))}
          <tr className="border-t-2 border-slate-900 font-bold">
            <PrintTd />
            <PrintTd>Total pieces</PrintTd>
            <PrintTd />
            <PrintTd right>{formatQty(total)}</PrintTd>
          </tr>
        </PrintTable>
        <PrintNotes
          notes={challan.notes}
          footer={
            <>
              {challan.status === "Voided" && (
                <p className="mb-1 font-semibold text-red-600">
                  Voided {formatDateTime(challan.voidedAt)}
                  {challan.voidReason && `: ${challan.voidReason}`}
                </p>
              )}
              Goods received in good condition unless noted above. Prepared {formatDateTime(challan.createdAt)}
              {challan.createdBy && ` by ${challan.createdBy}`}.
            </>
          }
        />
        <div className="grid grid-cols-4 gap-8 pt-12 text-center text-[12px] text-slate-600 break-inside-avoid">
          <div className="border-t border-slate-400 pt-1">Prepared by</div>
          <div className="border-t border-slate-400 pt-1">Storekeeper</div>
          <div className="border-t border-slate-400 pt-1">Driver</div>
          <div className="border-t border-slate-400 pt-1">Received by</div>
        </div>
      </PrintSheet>
    </>
  );
}
