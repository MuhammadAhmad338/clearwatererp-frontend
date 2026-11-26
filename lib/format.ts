import type { PublicConfig } from "./types";

export function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]!.toUpperCase())
      .join("") || "?"
  );
}

/** "inventory.view" -> { module: "Inventory", action: "View" } */
export function describePermission(permission: string) {
  const [module = permission, action = ""] = permission.split(".");
  const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  return { module: title(module), action: title(action) };
}

/** "2026-12-31" -> "31 Dec 2026". Parsed as a calendar date, so no timezone shift. */
export function formatDate(isoDate: string | null | undefined) {
  if (!isoDate) return "—";
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d!)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "Never";
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }) + " UTC";
}

/** "Ends today", "3 days left", "Expired 5 days ago" */
export function describeDaysLeft(daysLeft: number) {
  if (daysLeft < 0) return `Expired ${-daysLeft} day${daysLeft === -1 ? "" : "s"} ago`;
  if (daysLeft === 0) return "Ends today";
  return `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`;
}

/** Best way to reach the software owner, from the API's public config. */
export function supportContact(config: PublicConfig): { href: string; label: string } | null {
  if (config.supportWhatsApp) {
    const digits = config.supportWhatsApp.replace(/\D/g, "");
    return { href: `https://wa.me/${digits}`, label: `WhatsApp ${config.supportWhatsApp}` };
  }
  if (config.supportEmail) return { href: `mailto:${config.supportEmail}`, label: config.supportEmail };
  return null;
}

const moneyFmt = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qtyFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });

/** 1234.5 -> "1,234.50" (no currency symbol: the API doesn't define one yet). */
export function formatMoney(value: number | null | undefined) {
  return value === null || value === undefined ? "—" : moneyFmt.format(value);
}

/** 12.5 -> "12.5", 1000 -> "1,000" (up to 3 decimals, like the API). */
export function formatQty(value: number) {
  return qtyFmt.format(value);
}

/** "AdjustmentIn" -> "Adjustment in", "BankTransfer" -> "Bank transfer" */
export function humanize(value: string) {
  const words = value.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
