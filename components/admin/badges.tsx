import type { TenantStatus } from "@/lib/types";
import { describeDaysLeft } from "@/lib/format";

export function StatusBadge({ status }: { status: TenantStatus }) {
  const style = {
    Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    Expired: "bg-red-50 text-red-700 ring-red-600/20",
    Deactivated: "bg-slate-100 text-slate-600 ring-slate-500/20",
  }[status];
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}>{status}</span>;
}

export function DaysLeft({ daysLeft, status }: { daysLeft: number; status: TenantStatus }) {
  if (status === "Deactivated") return <span className="text-xs text-slate-400">—</span>;
  const tone = daysLeft < 0 ? "text-red-600" : daysLeft <= 7 ? "text-amber-600" : "text-slate-500";
  return <span className={`text-xs font-medium ${tone}`}>{describeDaysLeft(daysLeft)}</span>;
}
