import Link from "next/link";
import { buttonClass } from "@/components/ui/button-class";
import { PageHeader } from "@/components/ui/page";
import type { Me } from "@/lib/types";
import { can, P, writeAccess } from "@/lib/permissions";

const tabs = [
  { href: "/stock", label: "Stock levels" },
  { href: "/stock/low", label: "Low stock" },
  { href: "/stock/movements", label: "Movements" },
];

/** Header shared by the stock pages: title, adjust/transfer buttons and tabs. */
export function StockHeader({ user, current, description }: { user: Me; current: string; description: string }) {
  const adjust = writeAccess(user, P.StockAdjust);
  const transfer = writeAccess(user, P.StockTransfer);
  const linkOrDisabled = (href: string, label: string, access: { allowed: boolean; reason?: string }, variant: "primary" | "secondary") =>
    access.allowed ? (
      <Link href={href} className={buttonClass(variant)}>
        {label}
      </Link>
    ) : can(user, href.includes("adjust") ? P.StockAdjust : P.StockTransfer) ? (
      <span className={`${buttonClass(variant)} cursor-not-allowed opacity-50`} title={access.reason}>
        {label}
      </span>
    ) : null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Stock"
        description={description}
        actions={
          <>
            {linkOrDisabled("/stock/transfer", "Transfer stock", transfer, "secondary")}
            {linkOrDisabled("/stock/adjust", "Adjust stock", adjust, "primary")}
          </>
        }
      />
      <nav className="flex gap-1 border-b border-slate-200">
        {tabs.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            aria-current={t.href === current ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              t.href === current ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
