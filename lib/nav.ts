import { P } from "./permissions";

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
    | "undo";
  permission?: string;
};

export type NavSection = { title?: string; items: NavItem[] };

export const navSections: NavSection[] = [
  { items: [{ href: "/dashboard", label: "Dashboard", icon: "home" }] },
  {
    title: "Inventory",
    items: [
      { href: "/products", label: "Products", icon: "box", permission: P.InventoryView },
      { href: "/stock", label: "Stock levels", icon: "layers", permission: P.InventoryView },
      { href: "/stock/movements", label: "Stock movements", icon: "history", permission: P.InventoryView },
      { href: "/warehouses", label: "Warehouses", icon: "building", permission: P.InventoryView },
      { href: "/catalog", label: "Categories & units", icon: "tag", permission: P.InventoryView },
    ],
  },
  {
    title: "Sales",
    items: [
      { href: "/customers", label: "Customers", icon: "users", permission: P.CustomersView },
      { href: "/customers/payments", label: "Receipts", icon: "wallet", permission: P.CustomersView },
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
    title: "Administration",
    items: [
      { href: "/users", label: "Users", icon: "userCog", permission: P.UsersView },
      { href: "/roles", label: "Roles", icon: "shield", permission: P.RolesView },
      { href: "/company", label: "Company", icon: "building" },
    ],
  },
];

export function visibleSections(permissions: string[]): NavSection[] {
  return navSections
    .map((s) => ({ ...s, items: s.items.filter((i) => !i.permission || permissions.includes(i.permission)) }))
    .filter((s) => s.items.length > 0);
}

/** The nav item for a path: the longest href that matches (so /stock/movements isn't also /stock). */
export function activeHref(pathname: string, sections: NavSection[]) {
  return sections
    .flatMap((s) => s.items.map((i) => i.href))
    .filter((href) => pathname === href || pathname.startsWith(href + "/"))
    .sort((a, b) => b.length - a.length)[0];
}
