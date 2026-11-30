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
  /** Plan-only modules this company has, e.g. "Manufacturing". */
  features: PlanFeature[];
};

/** Modules sold on some plans only (Services/Subscriptions/PlanCatalog.cs). */
export type PlanFeature = "Expenses" | "Accounts" | "FinancialStatements" | "Manufacturing" | "Contracts" | "Payroll" | "Cheques";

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
  features: PlanFeature[];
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

/** What a stock item is for. null for services. */
export type ProductKind = "RawMaterial" | "FinishedGood" | "TradingGood";
export const PRODUCT_KINDS: ProductKind[] = ["RawMaterial", "FinishedGood", "TradingGood"];

export type ProductDto = {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  description: string | null;
  type: ProductType;
  kind: ProductKind | null;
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
  productKind: ProductKind | null;
};

export type StockMovementType =
  | "OpeningStock"
  | "AdjustmentIn"
  | "AdjustmentOut"
  | "TransferIn"
  | "TransferOut"
  | "PurchaseReceipt"
  | "PurchaseReturn"
  | "PurchaseVoid"
  | "Delivery"
  | "DeliveryVoid"
  | "Sale"
  | "SaleVoid"
  | "SalesReturn"
  | "ProductionIssue"
  | "ProductionReturn"
  | "ProductionConsumption"
  | "ProductionOutput"
  | "ProductionWastage";
export const STOCK_MOVEMENT_TYPES: StockMovementType[] = [
  "OpeningStock",
  "AdjustmentIn",
  "AdjustmentOut",
  "TransferIn",
  "TransferOut",
  "PurchaseReceipt",
  "PurchaseReturn",
  "PurchaseVoid",
  "Delivery",
  "DeliveryVoid",
  "Sale",
  "SaleVoid",
  "SalesReturn",
  "ProductionIssue",
  "ProductionReturn",
  "ProductionConsumption",
  "ProductionOutput",
  "ProductionWastage",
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
  productKind: ProductKind | null;
};

export type LowStockDto = {
  productId: string;
  sku: string;
  name: string;
  unitSymbol: string;
  onHand: number;
  reorderLevel: number;
  productKind: ProductKind | null;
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
  /** Unknown (undefined) for lines prefilled from an existing document. */
  kind?: ProductKind | null;
  /** Current cost price (weighted average after purchases); prefills unit cost on purchase lines. */
  costPrice: number;
  /** Prefills the unit price on sales lines. */
  salePrice?: number;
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
  | "PurchaseReturn"
  | "SalesInvoice"
  | "SalesInvoiceVoid"
  | "WithholdingTax"
  | "WithholdingTaxVoid"
  | "SalesReturn";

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

// ---------- Sales ----------

export type SalesOrderStatus = "Draft" | "Confirmed" | "PartiallyDelivered" | "Delivered" | "Closed" | "Cancelled";
export const SALES_ORDER_STATUSES: SalesOrderStatus[] = ["Draft", "Confirmed", "PartiallyDelivered", "Delivered", "Closed", "Cancelled"];

/** Delivery challans and sales invoices. */
export type SalesDocumentStatus = "Draft" | "Posted" | "Voided";
export const SALES_DOCUMENT_STATUSES: SalesDocumentStatus[] = ["Draft", "Posted", "Voided"];

export type SalesOrderSummary = {
  id: string;
  number: string;
  status: SalesOrderStatus;
  customerId: string;
  customerCode: string;
  customerName: string;
  warehouseName: string;
  orderDate: string;
  deliveryDate: string | null;
  customerReference: string | null;
  total: number;
  orderedQuantity: number;
  deliveredQuantity: number;
  invoicedQuantity: number;
  createdAt: string;
};

export type SalesOrderLine = {
  id: string;
  lineNumber: number;
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  quantity: number;
  deliveredQuantity: number;
  invoicedQuantity: number;
  pendingDelivery: number;
  deliveredNotInvoiced: number;
  unitPrice: number;
  discountPercent: number;
  taxPercent: number;
  lineTotal: number;
};

export type SalesOrder = {
  id: string;
  number: string;
  status: SalesOrderStatus;
  customerId: string;
  customerCode: string;
  customerName: string;
  warehouseId: string;
  warehouseName: string;
  orderDate: string;
  deliveryDate: string | null;
  customerReference: string | null;
  notes: string | null;
  withholdingTaxPercent: number;
  retentionPercent: number;
  subTotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  createdBy: string | null;
  createdAt: string;
  lines: SalesOrderLine[];
};

export type DeliveryChallanSummary = {
  id: string;
  number: string | null;
  status: SalesDocumentStatus;
  customerId: string;
  customerCode: string;
  customerName: string;
  warehouseName: string;
  salesOrderNumber: string | null;
  challanDate: string;
  vehicleNumber: string | null;
  totalQuantity: number;
  invoicedQuantity: number;
  createdAt: string;
};

export type DeliveryChallanLine = {
  id: string;
  lineNumber: number;
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  salesOrderLineId: string | null;
  quantity: number;
  invoicedQuantity: number;
  uninvoicedQuantity: number;
  unitCost: number;
};

export type DeliveryChallan = {
  id: string;
  number: string | null;
  status: SalesDocumentStatus;
  customerId: string;
  customerCode: string;
  customerName: string;
  warehouseId: string;
  warehouseName: string;
  salesOrderId: string | null;
  salesOrderNumber: string | null;
  customerReference: string | null;
  challanDate: string;
  vehicleNumber: string | null;
  driverName: string | null;
  deliveryAddress: string | null;
  notes: string | null;
  postedAt: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  createdBy: string | null;
  createdAt: string;
  lines: DeliveryChallanLine[];
};

export type SalesInvoiceSummary = {
  id: string;
  number: string | null;
  status: SalesDocumentStatus;
  customerId: string;
  customerCode: string;
  customerName: string;
  warehouseName: string;
  salesOrderNumber: string | null;
  invoiceDate: string;
  dueDate: string;
  customerReference: string | null;
  total: number;
  withholdingTaxAmount: number;
  retentionAmount: number;
  netReceivable: number;
  createdAt: string;
};

export type SalesInvoiceLine = {
  id: string;
  lineNumber: number;
  productId: string;
  sku: string;
  productName: string;
  unit: string;
  productType: ProductType;
  salesOrderLineId: string | null;
  deliveryChallanLineId: string | null;
  deliveryChallanNumber: string | null;
  quantity: number;
  returnedQuantity: number;
  unitPrice: number;
  discountPercent: number;
  taxPercent: number;
  netAmount: number;
  taxAmount: number;
  lineTotal: number;
  unitCost: number;
};

export type SalesInvoice = {
  id: string;
  number: string | null;
  status: SalesDocumentStatus;
  customerId: string;
  customerCode: string;
  customerName: string;
  customerTaxNumber: string | null;
  warehouseId: string;
  warehouseName: string;
  salesOrderId: string | null;
  salesOrderNumber: string | null;
  invoiceDate: string;
  dueDate: string;
  customerReference: string | null;
  notes: string | null;
  subTotal: number;
  discountTotal: number;
  taxTotal: number;
  total: number;
  withholdingTaxPercent: number;
  withholdingTaxAmount: number;
  retentionPercent: number;
  retentionAmount: number;
  retentionDueDate: string | null;
  /** total − withholding tax − retention: what the customer should pay now. */
  netReceivable: number;
  costTotal: number;
  grossProfit: number;
  returnedTotal: number;
  returnedWithholdingTax: number;
  returnedRetention: number;
  postedAt: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  createdBy: string | null;
  createdAt: string;
  lines: SalesInvoiceLine[];
};

export type SalesReturnLine = {
  id: string;
  salesInvoiceLineId: string;
  productId: string;
  sku: string;
  productName: string;
  quantity: number;
  netAmount: number;
  taxAmount: number;
  lineTotal: number;
};

export type SalesReturn = {
  id: string;
  number: string;
  salesInvoiceId: string;
  invoiceNumber: string | null;
  customerId: string;
  customerCode: string;
  customerName: string;
  warehouseId: string;
  warehouseName: string;
  returnDate: string;
  reason: string;
  subTotal: number;
  taxTotal: number;
  total: number;
  withholdingTaxAmount: number;
  retentionAmount: number;
  /** total − withholding tax share: how much the customer's balance went down. */
  creditedToCustomer: number;
  createdBy: string | null;
  createdAt: string;
  lines: SalesReturnLine[];
};

// ---------- Manufacturing (Pro) ----------

export type BomSummary = {
  id: string;
  code: string;
  name: string;
  productId: string;
  productSku: string;
  productName: string;
  outputQuantity: number;
  lineCount: number;
  isDefault: boolean;
  isActive: boolean;
};

export type BomLine = {
  id: string;
  lineNumber: number;
  componentId: string;
  sku: string;
  name: string;
  unit: string;
  quantity: number;
  wastagePercent: number;
  quantityWithWastage: number;
  unitCost: number;
  estimatedCost: number;
  notes: string | null;
};

export type Bom = {
  id: string;
  code: string;
  name: string;
  productId: string;
  productSku: string;
  productName: string;
  unit: string;
  outputQuantity: number;
  labourCostPerUnit: number;
  overheadCostPerUnit: number;
  isDefault: boolean;
  isActive: boolean;
  notes: string | null;
  estimatedMaterialCostPerUnit: number;
  estimatedUnitCost: number;
  productSalePrice: number;
  estimatedMarginPerUnit: number;
  lines: BomLine[];
};

export type ProductionOrderStatus = "Draft" | "Released" | "InProgress" | "Completed" | "Cancelled";
export const PRODUCTION_ORDER_STATUSES: ProductionOrderStatus[] = ["Draft", "Released", "InProgress", "Completed", "Cancelled"];

export type ProductionOrderSummary = {
  id: string;
  number: string;
  status: ProductionOrderStatus;
  productId: string;
  productSku: string;
  productName: string;
  plannedQuantity: number;
  producedQuantity: number;
  startDate: string;
  dueDate: string | null;
  salesOrderNumber: string | null;
  createdAt: string;
};

export type ProductionOrderLine = {
  id: string;
  lineNumber: number;
  componentId: string;
  sku: string;
  name: string;
  unit: string;
  quantityPerUnit: number;
  wastagePercent: number;
  plannedQuantity: number;
  stillToIssue: number;
  issuedQuantity: number;
  returnedQuantity: number;
  consumedQuantity: number;
  writtenOffQuantity: number;
  inWip: number;
  issuedValue: number;
  returnedValue: number;
  consumedValue: number;
  writtenOffValue: number;
  standardQuantity: number;
  expectedWastage: number;
  actualUsed: number;
  actualWastage: number;
  actualWastagePercent: number | null;
  overWastage: boolean;
};

export type ProductionEntryType = "Issue" | "Return" | "Output" | "WriteOff";

export type ProductionEntry = {
  id: string;
  type: ProductionEntryType;
  entryDate: string;
  outputQuantity: number;
  value: number;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
  lines: { componentId: string; sku: string; name: string; quantity: number; value: number }[];
};

export type ProductionOrder = {
  id: string;
  number: string;
  status: ProductionOrderStatus;
  productId: string;
  productSku: string;
  productName: string;
  unit: string;
  billOfMaterialsId: string | null;
  bomCode: string | null;
  salesOrderId: string | null;
  salesOrderNumber: string | null;
  rawMaterialWarehouseId: string;
  rawMaterialWarehouseName: string;
  wipWarehouseId: string;
  wipWarehouseName: string;
  finishedGoodsWarehouseId: string;
  finishedGoodsWarehouseName: string;
  plannedQuantity: number;
  producedQuantity: number;
  remainingQuantity: number;
  startDate: string;
  dueDate: string | null;
  notes: string | null;
  labourCostPerUnit: number;
  overheadCostPerUnit: number;
  materialCost: number;
  labourCost: number;
  overheadCost: number;
  wastageCost: number;
  outputValue: number;
  unitCost: number | null;
  completedAt: string | null;
  createdBy: string | null;
  createdAt: string;
  lines: ProductionOrderLine[];
  entries: ProductionEntry[];
};

export type WastageReportRow = {
  componentId: string;
  sku: string;
  name: string;
  unit: string;
  orderCount: number;
  standardQuantity: number;
  expectedWastage: number;
  actualUsed: number;
  actualWastage: number;
  expectedWastagePercent: number;
  actualWastagePercent: number | null;
  excessQuantity: number;
  excessValue: number;
};

// ---------- Cheques (Pro plan) ----------

export type ChequeDirection = "Received" | "Issued";
export const CHEQUE_DIRECTIONS: ChequeDirection[] = ["Received", "Issued"];
export type ChequeStatus = "Pending" | "Deposited" | "Cleared" | "Bounced" | "Cancelled";
export const CHEQUE_STATUSES: ChequeStatus[] = ["Pending", "Deposited", "Cleared", "Bounced", "Cancelled"];

export type ChequeEvent = { status: ChequeStatus; eventDate: string; note: string | null; createdBy: string | null; createdAt: string };

/** daysToChequeDate: 0 = can be banked today, positive = post-dated, negative = date passed. */
export type Cheque = {
  id: string;
  number: string;
  direction: ChequeDirection;
  partyId: string;
  partyCode: string;
  partyName: string;
  chequeNumber: string;
  bankName: string;
  branchName: string | null;
  chequeDate: string;
  issueDate: string;
  amount: number;
  status: ChequeStatus;
  daysToChequeDate: number;
  depositAccount: string | null;
  depositedOn: string | null;
  clearedOn: string | null;
  bouncedOn: string | null;
  bounceReason: string | null;
  bounceCount: number;
  cancelledOn: string | null;
  cancelReason: string | null;
  paymentId: string | null;
  paymentNumber: string | null;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
  events: ChequeEvent[];
};

export type ChequeSummaryRow = Pick<
  Cheque,
  "id" | "number" | "direction" | "partyId" | "partyName" | "chequeNumber" | "bankName" | "chequeDate" | "amount" | "status" | "daysToChequeDate"
>;
export type ChequeTotals = { count: number; amount: number };
export type ChequeDirectionSummary = {
  pending: ChequeTotals;
  deposited: ChequeTotals;
  bounced: ChequeTotals;
  overdue: ChequeSummaryRow[];
  dueSoon: ChequeSummaryRow[];
};
export type ChequeSummary = { today: string; dueWithinDays: number; received: ChequeDirectionSummary; issued: ChequeDirectionSummary };

// ---------- Payroll (Pro plan) ----------

export type PayFrequency = "Monthly" | "Weekly";
export const PAY_FREQUENCIES: PayFrequency[] = ["Monthly", "Weekly"];
export type EmployeeLoanType = "Advance" | "Loan";
export const EMPLOYEE_LOAN_TYPES: EmployeeLoanType[] = ["Advance", "Loan"];
export type EmployeeLoanStatus = "Active" | "Settled" | "Cancelled";
export const EMPLOYEE_LOAN_STATUSES: EmployeeLoanStatus[] = ["Active", "Settled", "Cancelled"];
export type PayRunStatus = "Draft" | "Finalised";
export const PAY_RUN_STATUSES: PayRunStatus[] = ["Draft", "Finalised"];

/** salary is per month (Monthly) or per week (Weekly). loanBalance: still to recover across active loans. */
export type Employee = {
  id: string;
  code: string;
  name: string;
  nationalId: string | null;
  phone: string | null;
  address: string | null;
  designation: string | null;
  department: string | null;
  joinDate: string;
  leftOn: string | null;
  isActive: boolean;
  payFrequency: PayFrequency;
  salary: number;
  overtimeRatePerHour: number;
  bankAccount: string | null;
  notes: string | null;
  loanBalance: number;
  createdAt: string;
};

export type LoanRecovery = {
  payRunId: string;
  payRunNumber: string;
  periodStart: string;
  periodEnd: string;
  runStatus: PayRunStatus;
  amount: number;
};

/** recovered counts finalised runs only; pendingRecovery is what draft runs plan to take. recoveries: GET by id only. */
export type EmployeeLoan = {
  id: string;
  number: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  type: EmployeeLoanType;
  loanDate: string;
  amount: number;
  instalmentAmount: number;
  recovered: number;
  outstanding: number;
  pendingRecovery: number;
  status: EmployeeLoanStatus;
  method: PaymentMethod;
  reference: string | null;
  note: string | null;
  cancelledOn: string | null;
  cancelReason: string | null;
  createdBy: string | null;
  createdAt: string;
  recoveries: LoanRecovery[];
};

export type PayslipRecovery = { loanId: string; loanNumber: string; loanType: EmployeeLoanType; amount: number };

export type Payslip = {
  id: string;
  payRunId: string;
  payRunNumber: string;
  frequency: PayFrequency;
  periodStart: string;
  periodEnd: string;
  runStatus: PayRunStatus;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  designation: string | null;
  salary: number;
  daysInPeriod: number;
  absentDays: number;
  absentDeduction: number;
  overtimeHours: number;
  overtimeRatePerHour: number;
  overtimeAmount: number;
  bonus: number;
  grossPay: number;
  loanRecovery: number;
  otherDeductions: number;
  netPay: number;
  note: string | null;
  isPaid: boolean;
  paidOn: string | null;
  paidMethod: PaymentMethod | null;
  paidReference: string | null;
  recoveries: PayslipRecovery[];
};

export type PayRunSummary = {
  id: string;
  number: string;
  frequency: PayFrequency;
  periodStart: string;
  periodEnd: string;
  status: PayRunStatus;
  employeeCount: number;
  totalGross: number;
  totalLoanRecovery: number;
  totalOtherDeductions: number;
  totalNet: number;
  paidCount: number;
  paidAmount: number;
  createdAt: string;
};

export type PayRun = {
  summary: PayRunSummary;
  note: string | null;
  finalisedAt: string | null;
  finalisedBy: string | null;
  createdBy: string | null;
  payslips: Payslip[];
};
