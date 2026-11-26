// Shapes returned by the ClearwaterERP API (ASP.NET serializes to camelCase; dates are "yyyy-MM-dd").

export type Plan = "Starter" | "Plus" | "Pro";
export const PLANS: Plan[] = ["Starter", "Plus", "Pro"];

export type Me = {
  userId: string;
  fullName: string;
  email: string;
  tenantId: string;
  companyName: string;
  plan: Plan;
  role: string;
  permissions: string[];
  mustChangePassword: boolean;
  paidUntil: string;
  subscriptionStatus: "Active" | "Expired";
  /** 0 = today is the last paid day, negative = expired. */
  daysLeft: number;
};

export type AuthResponse = {
  accessToken: string;
  expiresAt: string; // ISO date
  user: Me;
};

export type PublicConfig = {
  registrationEnabled: boolean;
  supportWhatsApp: string | null;
  supportEmail: string | null;
};

export type Subscription = {
  plan: Plan;
  paidUntil: string;
  status: "Active" | "Expired";
  daysLeft: number;
  isReadOnly: boolean;
  usage: { resource: "Users" | "Warehouses" | "Products"; used: number; limit: number | null }[];
};

// ---------- Platform admin ----------

export type AdminProfile = { id: string; fullName: string; email: string };

export type AdminAuthResponse = { accessToken: string; expiresAt: string; admin: AdminProfile };

export type TenantStatus = "Active" | "Expired" | "Deactivated";

export type AdminTenant = {
  id: string;
  name: string;
  plan: Plan;
  paidUntil: string;
  status: TenantStatus;
  daysLeft: number;
  isActive: boolean;
  ownerName: string | null;
  ownerEmail: string | null;
  activeUsers: number;
  adminNotes: string | null;
  createdAt: string;
};

export type AdminTenantUser = {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
};

export type PagedResult<T> = { items: T[]; page: number; pageSize: number; totalCount: number };

/** State returned by server actions to `useActionState`. */
export type FormState =
  | {
      message?: string;
      success?: boolean;
      fieldErrors?: Record<string, string[]>;
      values?: Record<string, string>;
      /** Shown once after creating a company or resetting a password. */
      credentials?: { email: string; temporaryPassword: string; companyName?: string; tenantId?: string };
    }
  | undefined;

// ---------- Company: users, roles, tenant ----------

export type UserDto = {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  roleId: string;
  roleName: string;
  lastLoginAt: string | null;
  createdAt: string;
};

export type RoleDto = {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
  permissions: string[];
  userCount: number;
};

export type TenantDto = { id: string; name: string; plan: Plan; isActive: boolean; createdAt: string };

// ---------- Inventory ----------

export type CategoryDto = { id: string; name: string; description: string | null; productCount: number };
export type UnitDto = { id: string; name: string; symbol: string; allowsDecimals: boolean; productCount: number };
export type WarehouseDto = {
  id: string;
  code: string;
  name: string;
  address: string | null;
  isDefault: boolean;
  isActive: boolean;
};

export type ProductType = "Stock" | "Service";

export type ProductDto = {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  description: string | null;
  type: ProductType;
  categoryId: string | null;
  categoryName: string | null;
  unitId: string;
  unitSymbol: string;
  costPrice: number;
  salePrice: number;
  reorderLevel: number;
  isActive: boolean;
  onHand: number;
  createdAt: string;
};

export type StockLevelDto = {
  productId: string;
  sku: string;
  productName: string;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  quantity: number;
  unitSymbol: string;
};

export type StockMovementType =
  | "OpeningStock"
  | "AdjustmentIn"
  | "AdjustmentOut"
  | "TransferIn"
  | "TransferOut"
  | "PurchaseReceipt"
  | "PurchaseReturn"
  | "PurchaseVoid";
export const STOCK_MOVEMENT_TYPES: StockMovementType[] = [
  "OpeningStock",
  "AdjustmentIn",
  "AdjustmentOut",
  "TransferIn",
  "TransferOut",
  "PurchaseReceipt",
  "PurchaseReturn",
  "PurchaseVoid",
];

export type StockMovementDto = {
  id: string;
  createdAt: string;
  productId: string;
  sku: string;
  productName: string;
  warehouseId: string;
  warehouseCode: string;
  type: StockMovementType;
  quantity: number;
  balanceAfter: number;
  unitCost: number | null;
  referenceType: string;
  referenceId: string;
  note: string | null;
  createdBy: string | null;
};

export type LowStockDto = {
  productId: string;
  sku: string;
  name: string;
  unitSymbol: string;
  onHand: number;
  reorderLevel: number;
};

export type StockDocumentResult = { referenceType: string; referenceId: string; movements: StockMovementDto[] };

/** Small product shape for pickers in stock forms. */
export type ProductOption = {
  id: string;
  sku: string;
  name: string;
  unitSymbol: string;
  onHand: number;
  type: ProductType;
  /** Current cost price (weighted average after purchases); prefills unit cost on purchase lines. */
  costPrice: number;
};

// ---------- Customers & suppliers ----------

export type PartyKind = "customers" | "suppliers";

export type PartyDto = {
  id: string;
  type: "Customer" | "Supplier";
  code: string;
  name: string;
  contactPerson: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  taxNumber: string | null;
  creditLimit: number | null;
  paymentTermsDays: number;
  notes: string | null;
  isActive: boolean;
  balance: number;
  createdAt: string;
};

export type LedgerEntryType =
  | "OpeningBalance"
  | "Payment"
  | "PaymentVoid"
  | "Adjustment"
  | "PurchaseBill"
  | "PurchaseBillVoid"
  | "PurchaseReturn";

export type LedgerEntryDto = {
  id: string;
  entryDate: string;
  type: LedgerEntryType;
  referenceNumber: string | null;
  description: string | null;
  debit: number;
  credit: number;
  balance: number;
};

export type StatementDto = {
  partyId: string;
  type: "Customer" | "Supplier";
  code: string;
  name: string;
  from: string | null;
  to: string | null;
  openingBalance: number;
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
  entries: LedgerEntryDto[];
};

export type PaymentMethod = "Cash" | "BankTransfer" | "Card" | "Cheque" | "MobileWallet" | "Other";
export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: "Cash", label: "Cash" },
  { value: "BankTransfer", label: "Bank transfer" },
  { value: "Card", label: "Card" },
  { value: "Cheque", label: "Cheque" },
  { value: "MobileWallet", label: "Mobile wallet" },
  { value: "Other", label: "Other" },
];

export type PaymentDto = {
  id: string;
  number: string;
  partyId: string;
  partyCode: string;
  partyName: string;
  paymentDate: string;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  note: string | null;
  isVoided: boolean;
  voidedAt: string | null;
  voidReason: string | null;
  createdBy: string | null;
  createdAt: string;
};

// ---------- Purchasing ----------

export type PurchaseOrderStatus = "Draft" | "Open" | "PartiallyReceived" | "Received" | "Closed" | "Cancelled";
export const PURCHASE_ORDER_STATUSES: PurchaseOrderStatus[] = ["Draft", "Open", "PartiallyReceived", "Received", "Closed", "Cancelled"];

export type PurchaseBillStatus = "Draft" | "Posted" | "Voided";
export const PURCHASE_BILL_STATUSES: PurchaseBillStatus[] = ["Draft", "Posted", "Voided"];

export type PurchaseOrderSummary = {
  id: string;
  number: string;
  status: PurchaseOrderStatus;
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  warehouseName: string;
  orderDate: string;
  expectedDate: string | null;
  total: number;
  createdAt: string;
};

export type PurchaseOrderLine = {
  id: string;
  lineNumber: number;
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  quantity: number;
  receivedQuantity: number;
  remainingQuantity: number;
  unitCost: number;
  discountPercent: number;
  taxPercent: number;
  lineTotal: number;
};

export type PurchaseOrder = {
  id: string;
  number: string;
  status: PurchaseOrderStatus;
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  warehouseId: string;
  warehouseName: string;
  orderDate: string;
  expectedDate: string | null;
  notes: string | null;
  subTotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  createdBy: string | null;
  createdAt: string;
  lines: PurchaseOrderLine[];
};

export type PurchaseBillSummary = {
  id: string;
  /** null while the bill is a draft. */
  number: string | null;
  status: PurchaseBillStatus;
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  warehouseName: string;
  billDate: string;
  dueDate: string;
  supplierInvoiceNumber: string | null;
  purchaseOrderNumber: string | null;
  total: number;
  createdAt: string;
};

export type PurchaseBillLine = {
  id: string;
  lineNumber: number;
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  productType: ProductType;
  purchaseOrderLineId: string | null;
  quantity: number;
  returnedQuantity: number;
  unitCost: number;
  discountPercent: number;
  taxPercent: number;
  netAmount: number;
  taxAmount: number;
  lineTotal: number;
};

export type PurchaseBill = {
  id: string;
  number: string | null;
  status: PurchaseBillStatus;
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  warehouseId: string;
  warehouseName: string;
  purchaseOrderId: string | null;
  purchaseOrderNumber: string | null;
  billDate: string;
  dueDate: string;
  supplierInvoiceNumber: string | null;
  notes: string | null;
  subTotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  returnedTotal: number;
  postedAt: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  createdBy: string | null;
  createdAt: string;
  lines: PurchaseBillLine[];
};

export type PurchaseReturnLine = {
  id: string;
  purchaseBillLineId: string;
  productId: string;
  sku: string;
  productName: string;
  quantity: number;
  netAmount: number;
  taxAmount: number;
  lineTotal: number;
};

export type PurchaseReturn = {
  id: string;
  number: string;
  purchaseBillId: string;
  billNumber: string | null;
  supplierId: string;
  supplierCode: string;
  supplierName: string;
  warehouseId: string;
  returnDate: string;
  reason: string;
  subTotal: number;
  taxTotal: number;
  total: number;
  createdBy: string | null;
  createdAt: string;
  lines: PurchaseReturnLine[];
};
