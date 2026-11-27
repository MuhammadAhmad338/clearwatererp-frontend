import { Badge } from "@/components/ui/page";
import { humanize } from "@/lib/format";
import type { ProductionOrderStatus, SalesDocumentStatus, SalesOrderStatus } from "@/lib/types";

type Tone = "green" | "red" | "blue" | "amber" | "gray";

const orderTones: Record<SalesOrderStatus, Tone> = {
  Draft: "gray",
  Confirmed: "blue",
  PartiallyDelivered: "amber",
  Delivered: "green",
  Closed: "gray",
  Cancelled: "red",
};

export function SalesOrderStatusBadge({ status }: { status: SalesOrderStatus }) {
  return <Badge tone={orderTones[status] ?? "gray"}>{humanize(status)}</Badge>;
}

const docTones: Record<SalesDocumentStatus, Tone> = { Draft: "gray", Posted: "green", Voided: "red" };

/** Challans and invoices. */
export function SalesDocStatusBadge({ status }: { status: SalesDocumentStatus }) {
  return <Badge tone={docTones[status] ?? "gray"}>{status}</Badge>;
}

const productionTones: Record<ProductionOrderStatus, Tone> = {
  Draft: "gray",
  Released: "blue",
  InProgress: "amber",
  Completed: "green",
  Cancelled: "red",
};

export function ProductionStatusBadge({ status }: { status: ProductionOrderStatus }) {
  return <Badge tone={productionTones[status] ?? "gray"}>{humanize(status)}</Badge>;
}
