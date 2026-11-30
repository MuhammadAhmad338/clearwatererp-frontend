import type { Me, PlanFeature } from "./types";

/** Permission keys from the API (Authorization/Permissions.cs). */
export const P = {
  TenantManage: "tenant.manage",
  UsersView: "users.view",
  UsersManage: "users.manage",
  RolesView: "roles.view",
  RolesManage: "roles.manage",
  InventoryView: "inventory.view",
  InventoryManage: "inventory.manage",
  StockAdjust: "stock.adjust",
  StockTransfer: "stock.transfer",
  CustomersView: "customers.view",
  CustomersManage: "customers.manage",
  CustomersPayments: "customers.payments",
  SuppliersView: "suppliers.view",
  SuppliersManage: "suppliers.manage",
  SuppliersPayments: "suppliers.payments",
  PurchasesView: "purchases.view",
  PurchasesManage: "purchases.manage",
  PurchasesPost: "purchases.post",
  SalesView: "sales.view",
  SalesManage: "sales.manage",
  SalesDispatch: "sales.dispatch",
  SalesPost: "sales.post",
  ManufacturingView: "manufacturing.view",
  ManufacturingManage: "manufacturing.manage",
  ManufacturingProduce: "manufacturing.produce",
  ChequesView: "cheques.view",
  ChequesManage: "cheques.manage",
  PayrollView: "payroll.view",
  PayrollManage: "payroll.manage",
} as const;

/** Readable labels for the role editor, grouped by module. */
export const PERMISSION_GROUPS: { module: string; items: { key: string; label: string; hint?: string }[] }[] = [
  { module: "Company", items: [{ key: P.TenantManage, label: "Manage company settings", hint: "Rename the company" }] },
  {
    module: "Users & roles",
    items: [
      { key: P.UsersView, label: "View users" },
      { key: P.UsersManage, label: "Manage users", hint: "Invite, edit, disable" },
      { key: P.RolesView, label: "View roles" },
      { key: P.RolesManage, label: "Manage roles" },
    ],
  },
  {
    module: "Inventory",
    items: [
      { key: P.InventoryView, label: "View inventory", hint: "Products, stock levels, history" },
      { key: P.InventoryManage, label: "Manage catalog", hint: "Products, categories, units, warehouses" },
      { key: P.StockAdjust, label: "Adjust stock", hint: "Opening stock, counts, damage" },
      { key: P.StockTransfer, label: "Transfer stock", hint: "Between warehouses" },
    ],
  },
  {
    module: "Customers",
    items: [
      { key: P.CustomersView, label: "View customers" },
      { key: P.CustomersManage, label: "Manage customers" },
      { key: P.CustomersPayments, label: "Receive payments & adjust balances" },
    ],
  },
  {
    module: "Suppliers",
    items: [
      { key: P.SuppliersView, label: "View suppliers" },
      { key: P.SuppliersManage, label: "Manage suppliers" },
      { key: P.SuppliersPayments, label: "Pay suppliers & adjust balances" },
    ],
  },
  {
    module: "Purchasing",
    items: [
      { key: P.PurchasesView, label: "View purchases", hint: "Orders, bills, returns" },
      { key: P.PurchasesManage, label: "Manage purchases", hint: "Create orders and draft bills" },
      { key: P.PurchasesPost, label: "Post purchases", hint: "Post or void bills (stock and balances change), returns" },
    ],
  },
  {
    module: "Sales",
    items: [
      { key: P.SalesView, label: "View sales", hint: "Orders, challans, invoices, returns" },
      { key: P.SalesManage, label: "Manage sales", hint: "Create orders and draft challans and invoices" },
      { key: P.SalesDispatch, label: "Dispatch goods", hint: "Post or void delivery challans / gate passes (stock goes out). For storekeepers" },
      { key: P.SalesPost, label: "Post sales", hint: "Post or void invoices (customer balances change), returns" },
    ],
  },
  {
    module: "Manufacturing (Pro plan)",
    items: [
      { key: P.ManufacturingView, label: "View manufacturing", hint: "BOMs, production orders, wastage report" },
      { key: P.ManufacturingManage, label: "Plan production", hint: "Create BOMs and production orders; release or cancel them" },
      { key: P.ManufacturingProduce, label: "Run production", hint: "Issue and return material, receive finished goods, complete orders" },
    ],
  },
  {
    module: "Cheques (Pro plan)",
    items: [
      { key: P.ChequesView, label: "View cheques", hint: "Cheque register, post-dated and overdue cheques" },
      { key: P.ChequesManage, label: "Manage cheques", hint: "Record, deposit, clear, bounce or cancel cheques (clearing changes balances)" },
    ],
  },
  {
    module: "Payroll (Pro plan)",
    items: [
      { key: P.PayrollView, label: "View payroll", hint: "Employees, salaries, pay runs, loans and advances" },
      { key: P.PayrollManage, label: "Manage payroll", hint: "Add employees, give advances, prepare, finalise and pay salaries" },
    ],
  },
];

export function hasFeature(user: Me, feature: PlanFeature) {
  return (user.features ?? []).includes(feature);
}

export function can(user: Me, permission: string) {
  return user.permissions.includes(permission);
}

/** Expired subscriptions are read-only: the API rejects every write with 402. */
export function isReadOnly(user: Me) {
  return user.subscriptionStatus === "Expired";
}

export const READ_ONLY_REASON = "Your subscription has expired, so changes are disabled until it's renewed.";

/** Whether a write button should be enabled, and why not. */
export function writeAccess(user: Me, permission: string): { allowed: boolean; reason?: string } {
  if (!can(user, permission)) return { allowed: false, reason: "Your role doesn't allow this." };
  if (isReadOnly(user)) return { allowed: false, reason: READ_ONLY_REASON };
  return { allowed: true };
}
