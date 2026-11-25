"use server";

import { redirect } from "next/navigation";
import { apiFetch, ApiError } from "@/lib/api";
import { clearSession, getSessionToken, setSession } from "@/lib/session";
import type { AuthResponse, FormState } from "@/lib/types";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Mirrors the API's StrongPassword rule so users get instant feedback. */
function passwordErrors(password: string): string[] {
  const errors: string[] = [];
  if (password.length < 8) errors.push("Password must be at least 8 characters.");
  if (password.length > 72) errors.push("Password must be at most 72 characters.");
  if (!/[A-Za-z]/.test(password)) errors.push("Password must contain a letter.");
  if (!/[0-9]/.test(password)) errors.push("Password must contain a number.");
  return errors;
}

/** Only allow same-site relative redirects (blocks "//evil.com" style open redirects). */
function safeNext(value: FormDataEntryValue | null): string {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

function str(formData: FormData, key: string) {
  const v = formData.get(key);
  return typeof v === "string" ? v.trim() : "";
}

function toFormState(err: unknown, values?: Record<string, string>): FormState {
  if (err instanceof ApiError) {
    return { message: err.message, fieldErrors: err.fieldErrors, values };
  }
  console.error(err);
  return { message: "Something went wrong. Please try again.", values };
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = str(formData, "email");
  const password = formData.get("password")?.toString() ?? "";
  const values = { email };

  const fieldErrors: Record<string, string[]> = {};
  if (!email) fieldErrors.email = ["Email is required."];
  if (!password) fieldErrors.password = ["Password is required."];
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  try {
    const res = await apiFetch<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: { email, password },
    });
    await setSession(res.accessToken, res.expiresAt);
  } catch (err) {
    return toFormState(err, values);
  }

  redirect(safeNext(formData.get("next")));
}

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const companyName = str(formData, "companyName");
  const fullName = str(formData, "fullName");
  const email = str(formData, "email");
  const password = formData.get("password")?.toString() ?? "";
  const confirmPassword = formData.get("confirmPassword")?.toString() ?? "";
  const values = { companyName, fullName, email };

  const fieldErrors: Record<string, string[]> = {};
  if (!companyName) fieldErrors.companyName = ["Company name is required."];
  else if (companyName.length > 200) fieldErrors.companyName = ["Company name must be at most 200 characters."];
  if (!fullName) fieldErrors.fullName = ["Your name is required."];
  else if (fullName.length > 200) fieldErrors.fullName = ["Name must be at most 200 characters."];
  if (!EMAIL_RE.test(email)) fieldErrors.email = ["Enter a valid email address."];
  const pwErrors = passwordErrors(password);
  if (pwErrors.length) fieldErrors.password = pwErrors;
  else if (password !== confirmPassword) fieldErrors.confirmPassword = ["Passwords don't match."];
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  try {
    const res = await apiFetch<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: { companyName, fullName, email, password },
    });
    await setSession(res.accessToken, res.expiresAt);
  } catch (err) {
    return toFormState(err, values);
  }

  redirect("/dashboard");
}

export async function changePassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const currentPassword = formData.get("currentPassword")?.toString() ?? "";
  const newPassword = formData.get("newPassword")?.toString() ?? "";
  const confirmPassword = formData.get("confirmPassword")?.toString() ?? "";

  const fieldErrors: Record<string, string[]> = {};
  if (!currentPassword) fieldErrors.currentPassword = ["Current password is required."];
  const pwErrors = passwordErrors(newPassword);
  if (pwErrors.length) fieldErrors.newPassword = pwErrors;
  else if (newPassword === currentPassword) fieldErrors.newPassword = ["New password must be different."];
  else if (newPassword !== confirmPassword) fieldErrors.confirmPassword = ["Passwords don't match."];
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const token = await getSessionToken();
  if (!token) redirect("/login");

  try {
    await apiFetch<void>("/api/auth/change-password", {
      method: "POST",
      token,
      body: { currentPassword, newPassword },
    });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) redirect("/logout?reason=expired");
    if (err instanceof ApiError && err.status === 400 && !Object.keys(err.fieldErrors).length) {
      // Business rule failure, e.g. "Current password is incorrect."
      return { fieldErrors: { currentPassword: [err.message] } };
    }
    return toFormState(err);
  }

  return { success: true, message: "Your password has been changed." };
}

export async function logout() {
  await clearSession();
  redirect("/login");
}
