import { Badge } from "@/components/ui/page";
import type { ChequeDirection, ChequeStatus, EmployeeLoanStatus, PayRunStatus } from "@/lib/types";

type Tone = "green" | "red" | "blue" | "amber" | "gray";

const chequeTones: Record<ChequeStatus, Tone> = {
  Pending: "amber",
  Deposited: "blue",
  Cleared: "green",
  Bounced: "red",
  Cancelled: "gray",
};

export function ChequeStatusBadge({ status }: { status: ChequeStatus }) {
  return <Badge tone={chequeTones[status] ?? "gray"}>{status}</Badge>;
}

export function ChequeDirectionBadge({ direction }: { direction: ChequeDirection }) {
  return <Badge tone={direction === "Received" ? "green" : "blue"}>{direction === "Received" ? "Received" : "Issued"}</Badge>;
}

/** "Post-dated, 12 days" / "Due today" / "Date passed 3 days ago": only meaningful while a cheque is pending. */
export function ChequeDateHint({ days, status }: { days: number; status: ChequeStatus }) {
  if (status !== "Pending") return null;
  if (days > 0) return <span className="text-xs text-slate-500">Post-dated · {days} day{days === 1 ? "" : "s"} to go</span>;
  if (days === 0) return <span className="text-xs font-medium text-amber-700">Due today</span>;
  return <span className="text-xs font-medium text-red-600">Date passed {-days} day{days === -1 ? "" : "s"} ago</span>;
}

const loanTones: Record<EmployeeLoanStatus, Tone> = { Active: "amber", Settled: "green", Cancelled: "gray" };

export function LoanStatusBadge({ status }: { status: EmployeeLoanStatus }) {
  return <Badge tone={loanTones[status] ?? "gray"}>{status}</Badge>;
}

export function PayRunStatusBadge({ status }: { status: PayRunStatus }) {
  return <Badge tone={status === "Finalised" ? "green" : "gray"}>{status}</Badge>;
}
