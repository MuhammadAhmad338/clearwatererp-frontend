import { Badge } from "@/components/ui/page";
import { humanize } from "@/lib/format";
import type { StockMovementType } from "@/lib/types";

const tones: Record<StockMovementType, "green" | "red" | "blue" | "amber" | "gray"> = {
  OpeningStock: "blue",
  AdjustmentIn: "green",
  AdjustmentOut: "red",
  TransferIn: "green",
  TransferOut: "amber",
  PurchaseReceipt: "green",
  PurchaseReturn: "amber",
  PurchaseVoid: "red",
};

export function MovementTypeBadge({ type }: { type: StockMovementType }) {
  return <Badge tone={tones[type] ?? "gray"}>{humanize(type)}</Badge>;
}
