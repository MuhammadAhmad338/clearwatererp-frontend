// Sidebar modules. `permission` hides an item from users who lack it;
// `soon` marks modules whose screens aren't built yet.
export type NavItem = {
  href: string;
  label: string;
  icon: "home" | "box" | "users" | "truck" | "userCog" | "shield" | "building";
  permission?: string;
  soon?: boolean;
};

export type NavSection = { title?: string; items: NavItem[] };

export const navSections: NavSection[] = [
  { items: [{ href: "/dashboard", label: "Dashboard", icon: "home" }] },
  {
    title: "Operations",
    items: [
      { href: "/inventory", label: "Inventory", icon: "box", permission: "inventory.view", soon: true },
      { href: "/customers", label: "Customers", icon: "users", permission: "customers.view", soon: true },
      { href: "/suppliers", label: "Suppliers", icon: "truck", permission: "suppliers.view", soon: true },
    ],
  },
  {
    title: "Administration",
    items: [
      { href: "/users", label: "Users", icon: "userCog", permission: "users.view", soon: true },
      { href: "/roles", label: "Roles", icon: "shield", permission: "roles.view", soon: true },
      { href: "/company", label: "Company", icon: "building", permission: "tenant.manage", soon: true },
    ],
  },
];

export function visibleSections(permissions: string[]): NavSection[] {
  return navSections
    .map((s) => ({ ...s, items: s.items.filter((i) => !i.permission || permissions.includes(i.permission)) }))
    .filter((s) => s.items.length > 0);
}
