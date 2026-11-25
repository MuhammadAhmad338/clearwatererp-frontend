// Shapes returned by the ClearwaterERP API (ASP.NET serializes to camelCase).

export type Me = {
  userId: string;
  fullName: string;
  email: string;
  tenantId: string;
  companyName: string;
  plan: string;
  role: string;
  permissions: string[];
};

export type AuthResponse = {
  accessToken: string;
  expiresAt: string; // ISO date
  user: Me;
};

/** State returned by auth server actions to `useActionState`. */
export type FormState =
  | {
      message?: string;
      success?: boolean;
      fieldErrors?: Record<string, string[]>;
      values?: Record<string, string>;
    }
  | undefined;
