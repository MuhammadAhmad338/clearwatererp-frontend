"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import { adminFetch, clearAdminSession, setAdminSession } from "@/lib/admin";
import {
  PLANS,
  type AdminAuthResponse,
  type AdminTenant,
  type FormState,
  type Plan,
} from "@/lib/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function str(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function isPlan(v: string): v is Plan {
  return (PLANS as string[]).includes(v);
}

function toFormState(err: unknown, values?: Record<string, string>): FormState {
  // redirect() from adminFetch (session expired) must propagate, not become an error message.
  unstable_rethrow(err);
  if (err instanceof ApiError)
    return { message: err.message, fieldErrors: err.fieldErrors, values };
  console.error(err);
  return { message: "Something went wrong. Please try again.", values };
}

/** Only allow paths inside the admin area. */
function safeAdminNext(value: FormDataEntryValue | null) {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin";
}

export async function adminLogin(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = str(formData, "email");
  const password = formData.get("password")?.toString() ?? "";
  const values = { email };
  if (!email || !password) {
    return {
      fieldErrors: {
        ...(!email && { email: ["Email is required."] }),
        ...(!password && { password: ["Password is required."] }),
      },
      values,
    };
  }

  try {
    const res = await apiFetch<AdminAuthResponse>("/api/admin/auth/login", {
      method: "POST",
      body: { email, password },
    });
    await setAdminSession(res.accessToken, res.expiresAt, res.admin);
  } catch (err) {
    return toFormState(err, values);
  }
  redirect(safeAdminNext(formData.get("next")));
}

export async function adminLogout() {
  await clearAdminSession();
  redirect("/admin/login");
}

export async function createTenant(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = {
    companyName: str(formData, "companyName"),
    ownerFullName: str(formData, "ownerFullName"),
    ownerEmail: str(formData, "ownerEmail"),
    temporaryPassword: str(formData, "temporaryPassword"),
    plan: str(formData, "plan"),
    paidUntil: str(formData, "paidUntil"),
    adminNotes: str(formData, "adminNotes"),
  };

  const fieldErrors: Record<string, string[]> = {};
  if (!values.companyName)
    fieldErrors.companyName = ["Company name is required."];
  if (!values.ownerFullName)
    fieldErrors.ownerFullName = ["Owner name is required."];
  if (!EMAIL_RE.test(values.ownerEmail))
    fieldErrors.ownerEmail = ["Enter a valid email address."];
  if (values.temporaryPassword) {
    const p = values.temporaryPassword;
    if (
      p.length < 8 ||
      p.length > 72 ||
      !/[A-Za-z]/.test(p) ||
      !/[0-9]/.test(p)
    ) {
      fieldErrors.temporaryPassword = [
        "Use 8–72 characters with a letter and a number, or leave blank to generate one.",
      ];
    }
  }
  if (!isPlan(values.plan)) fieldErrors.plan = ["Choose a plan."];
  if (!DATE_RE.test(values.paidUntil))
    fieldErrors.paidUntil = ["Choose the paid-until date."];
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  try {
    const res = await adminFetch<{
      tenant: AdminTenant;
      ownerEmail: string;
      temporaryPassword: string;
    }>("/api/admin/tenants", {
      method: "POST",
      body: {
        companyName: values.companyName,
        ownerFullName: values.ownerFullName,
        ownerEmail: values.ownerEmail,
        temporaryPassword: values.temporaryPassword || null,
        plan: values.plan,
        paidUntil: values.paidUntil,
        adminNotes: values.adminNotes || null,
      },
    });
    return {
      success: true,
      credentials: {
        email: res.ownerEmail,
        temporaryPassword: res.temporaryPassword,
        companyName: res.tenant.name,
        tenantId: res.tenant.id,
      },
    };
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      return { fieldErrors: { ownerEmail: [err.message] }, values };
    }
    return toFormState(err, values);
  }
}

export async function updateSubscription(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = str(formData, "tenantId");
  const plan = str(formData, "plan");
  const paidUntil = str(formData, "paidUntil");
  const adminNotes = str(formData, "adminNotes");

  const fieldErrors: Record<string, string[]> = {};
  if (!isPlan(plan)) fieldErrors.plan = ["Choose a plan."];
  if (!DATE_RE.test(paidUntil))
    fieldErrors.paidUntil = ["Choose the paid-until date."];
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  try {
    await adminFetch<AdminTenant>(
      `/api/admin/tenants/${encodeURIComponent(id)}/subscription`,
      {
        method: "PUT",
        body: { plan, paidUntil, adminNotes: adminNotes || null },
      },
    );
  } catch (err) {
    return toFormState(err);
  }
  refresh();
  return {
    success: true,
    message: "Subscription saved. It takes effect immediately.",
  };
}

export async function setTenantActive(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = str(formData, "tenantId");
  const activate = formData.get("activate") === "true";
  try {
    await adminFetch<AdminTenant>(
      `/api/admin/tenants/${encodeURIComponent(id)}/${activate ? "activate" : "deactivate"}`,
      { method: "POST" },
    );
  } catch (err) {
    return toFormState(err);
  }
  refresh();
  return {
    success: true,
    message: activate ? "Company switched back on." : "Company switched off.",
  };
}

export async function resetUserPassword(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const tenantId = str(formData, "tenantId");
  const userId = str(formData, "userId");
  try {
    const res = await adminFetch<{ email: string; temporaryPassword: string }>(
      `/api/admin/tenants/${encodeURIComponent(tenantId)}/users/${encodeURIComponent(userId)}/reset-password`,
      { method: "POST", body: { temporaryPassword: null } },
    );
    refresh();
    return { success: true, credentials: res };
  } catch (err) {
    return toFormState(err);
  }
}
