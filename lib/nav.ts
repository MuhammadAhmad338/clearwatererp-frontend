import { P } from "./permissions";
import type { PlanFeature } from "./types";

// Sidebar modules. `permission` hides an item from users who lack it.
export type NavItem = {
  href: string;
  label: string;
  icon:
    | "home"
    | "box"
    | "users"
    | "truck"
    | "userCog"
    | "shield"
    | "building"
    | "layers"
    | "history"
    | "tag"
    | "wallet"
    | "clipboard"
    | "receipt"
    | "undo"
    | "factory"
    | "list"
    | "chart"
    | "cheque"
    | "idCard"
    | "raw";
  permission?: string;
  /** Plan-only module: hidden unless the company's plan includes it. */
  feature?: PlanFeature;
};

export type NavSection = { title?: string; items: NavItem[] };

export const navSections: NavSection[] = [
  { items: [{ href: "/dashboard", label: "Dashboard", icon: "home" }] },
  {
    title: "Inventory",
    items: [
      { href: "/products", label: "Products", icon: "box", permission: P.InventoryView },
      { href: "/raw-materials", label: "Raw materials", icon: "raw", permission: P.InventoryView },
      { href: "/stock", label: "Stock levels", icon: "layers", permission: P.InventoryView },
      { href: "/stock/movements", label: "Stock movements", icon: "history", permission: P.InventoryView },
      { href: "/warehouses", label: "Warehouses", icon: "building", permission: P.InventoryView },
      { href: "/catalog", label: "Categories & units", icon: "tag", permission: P.InventoryView },
    ],
  },
  {
    title: "Sales",
    items: [
      { href: "/sales/orders", label: "Sales orders", icon: "clipboard", permission: P.SalesView },
      { href: "/sales/challans", label: "Delivery challans", icon: "truck", permission: P.SalesView },
      { href: "/sales/invoices", label: "Invoices", icon: "receipt", permission: P.SalesView },
      { href: "/sales/returns", label: "Sales returns", icon: "undo", permission: P.SalesView },
      { href: "/customers", label: "Customers", icon: "users", permission: P.CustomersView },
      { href: "/customers/payments", label: "Receipts", icon: "wallet", permission: P.CustomersView },
    ],
  },
  {
    title: "Manufacturing",
    items: [
      { href: "/manufacturing/orders", label: "Production orders", icon: "factory", permission: P.ManufacturingView, feature: "Manufacturing" },
      { href: "/manufacturing/boms", label: "Bills of materials", icon: "list", permission: P.ManufacturingView, feature: "Manufacturing" },
      { href: "/manufacturing/wastage", label: "Wastage report", icon: "chart", permission: P.ManufacturingView, feature: "Manufacturing" },
    ],
  },
  {
    title: "Purchasing",
    items: [
      { href: "/purchases/orders", label: "Purchase orders", icon: "clipboard", permission: P.PurchasesView },
      { href: "/purchases/bills", label: "Bills", icon: "receipt", permission: P.PurchasesView },
      { href: "/purchases/returns", label: "Purchase returns", icon: "undo", permission: P.PurchasesView },
      { href: "/suppliers", label: "Suppliers", icon: "truck", permission: P.SuppliersView },
      { href: "/suppliers/payments", label: "Supplier payments", icon: "wallet", permission: P.SuppliersView },
    ],
  },
  {
    title: "Finance",
    items: [
      { href: "/cheques", label: "Cheques", icon: "cheque", permission: P.ChequesView, feature: "Cheques" },
    ],
  },
  {
    title: "Payroll",
    items: [
      { href: "/payroll/runs", label: "Pay runs", icon: "receipt", permission: P.PayrollView, feature: "Payroll" },
      { href: "/payroll/employees", label: "Employees", icon: "idCard", permission: P.PayrollView, feature: "Payroll" },
      { href: "/payroll/loans", label: "Loans & advances", icon: "wallet", permission: P.PayrollView, feature: "Payroll" },
    ],
  },
  {
    title: "Administration",
    items: [
      { href: "/users", label: "Users", icon: "userCog", permission: P.UsersView },
      { href: "/roles", label: "Roles", icon: "shield", permission: P.RolesView },
      { href: "/company", label: "Company", icon: "building" },
    ],
  },
];

export function visibleSections(permissions: string[], features: string[] = []): NavSection[] {
  return navSections
    .map((s) => ({
      ...s,
      items: s.items.filter(
        (i) => (!i.permission || permissions.includes(i.permission)) && (!i.feature || features.includes(i.feature)),
      ),
    }))
    .filter((s) => s.items.length > 0);
}

/** The nav item for a path: the longest href that matches (so /stock/movements isn't also /stock). */
export function activeHref(pathname: string, sections: NavSection[]) {
  return sections
    .flatMap((s) => s.items.map((i) => i.href))
    .filter((href) => pathname === href || pathname.startsWith(href + "/"))
    .sort((a, b) => b.length - a.length)[0];
}
