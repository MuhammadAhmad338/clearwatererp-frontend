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
