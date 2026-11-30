"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { ApiError } from "@/lib/api";
import { erpFetch } from "@/lib/erp";
import type { Employee, EmployeeLoan, FormState, PayRun } from "@/lib/types";

// ---------- helpers ----------

function text(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
}
const req = (fd: FormData, key: string) => text(fd, key) ?? "";
const enc = (fd: FormData, key = "id") => encodeURIComponent(req(fd, key));
const num0 = (v: string | null) => (v === null ? 0 : Number(v));

function toState(err: unknown): FormState {
  unstable_rethrow(err);
  if (err instanceof ApiError) return { message: err.message, fieldErrors: err.fieldErrors };
  console.error(err);
  return { message: "Something went wrong. Please try again." };
}

async function run<T>(call: () => Promise<T>, message: string, redirectTo?: (result: T) => string): Promise<FormState> {
  let result: T;
  try {
    result = await call();
  } catch (err) {
    return toState(err);
  }
  if (redirectTo) redirect(redirectTo(result));
  refresh();
  return { success: true, message };
}

// ---------- Employees ----------

export async function saveEmployee(_p: FormState, fd: FormData): Promise<FormState> {
  const fieldErrors: Record<string, string[]> = {};
  if (!text(fd, "name")) fieldErrors.name = ["Enter the employee's name."];
  if (!text(fd, "joinDate")) fieldErrors.joinDate = ["Enter the joining date."];
  if (text(fd, "salary") === null) fieldErrors.salary = ["Enter the salary."];
  if (Object.keys(fieldErrors).length) return { message: "Please fix the highlighted fields.", fieldErrors };

  const id = text(fd, "id");
  const body = {
    code: text(fd, "code"),
    name: req(fd, "name"),
    nationalId: text(fd, "nationalId"),
    phone: text(fd, "phone"),
    address: text(fd, "address"),
    designation: text(fd, "designation"),
    department: text(fd, "department"),
    joinDate: text(fd, "joinDate"),
    leftOn: text(fd, "leftOn"),
    payFrequency: text(fd, "payFrequency") ?? "Monthly",
    salary: Number(req(fd, "salary")),
    overtimeRatePerHour: num0(text(fd, "overtimeRatePerHour")),
    bankAccount: text(fd, "bankAccount"),
    notes: text(fd, "notes"),
  };
  return run(
    () =>
      id
        ? erpFetch<Employee>(`/api/payroll/employees/${encodeURIComponent(id)}`, { method: "PUT", body })
        : erpFetch<Employee>("/api/payroll/employees", { method: "POST", body }),
    "Employee saved.",
    (employee) => `/payroll/employees/${employee.id}`,
  );
}

export async function deleteEmployee(_p: FormState, fd: FormData): Promise<FormState> {
  return run(() => erpFetch(`/api/payroll/employees/${enc(fd)}`, { method: "DELETE" }), "Employee deleted.", () => "/payroll/employees");
}

// ---------- Loans & advances ----------

export async function createLoan(_p: FormState, fd: FormData): Promise<FormState> {
  const fieldErrors: Record<string, string[]> = {};
  if (!text(fd, "employeeId")) fieldErrors.employeeId = ["Choose an employee."];
  const amount = Number(req(fd, "amount"));
  if (!(amount > 0)) fieldErrors.amount = ["Enter an amount greater than zero."];
  if (Object.keys(fieldErrors).length) return { message: "Please fix the highlighted fields.", fieldErrors };
  const instalment = text(fd, "instalmentAmount");
  return run(
    () =>
      erpFetch<EmployeeLoan>("/api/payroll/loans", {
        method: "POST",
        body: {
          employeeId: req(fd, "employeeId"),
          type: text(fd, "type") ?? "Advance",
          loanDate: text(fd, "loanDate"),
          amount,
          instalmentAmount: instalment === null ? null : Number(instalment),
          method: text(fd, "method") ?? "Cash",
          reference: text(fd, "reference"),
          note: text(fd, "note"),
        },
      }),
    "Saved.",
    (loan) => `/payroll/loans/${loan.id}`,
  );
}

export async function updateLoanInstalment(_p: FormState, fd: FormData): Promise<FormState> {
  return run(
    () =>
      erpFetch(`/api/payroll/loans/${enc(fd)}/instalment`, {
        method: "PUT",
        body: { instalmentAmount: Number(req(fd, "instalmentAmount")) },
      }),
    "Instalment updated.",
  );
}

export async function cancelLoan(_p: FormState, fd: FormData): Promise<FormState> {
  if (!text(fd, "reason")) return { message: "Enter the reason.", fieldErrors: { reason: ["Say why it's cancelled."] } };
  return run(
    () => erpFetch(`/api/payroll/loans/${enc(fd)}/cancel`, { method: "POST", body: { reason: req(fd, "reason") } }),
    "Cancelled.",
  );
}

// ---------- Pay runs ----------

export async function createPayRun(_p: FormState, fd: FormData): Promise<FormState> {
  const frequency = text(fd, "frequency") ?? "Monthly";
  // Monthly runs pick a month (yyyy-MM); weekly runs pick the week's first day.
  const month = text(fd, "month");
  const periodStart = frequency === "Monthly" ? (month ? `${month}-01` : null) : text(fd, "periodStart");
  if (!periodStart) {
    const key = frequency === "Monthly" ? "month" : "periodStart";
    return { message: "Choose the pay period.", fieldErrors: { [key]: ["Choose the pay period."] } };
  }
  return run(
    () => erpFetch<PayRun>("/api/payroll/runs", { method: "POST", body: { frequency, periodStart, note: text(fd, "note") } }),
    "Pay run created.",
    (r) => `/payroll/runs/${r.summary.id}`,
  );
}

export async function refreshPayRun(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/payroll/runs/${enc(fd)}/refresh`, { method: "POST" }), "Employees and salaries refreshed.");
}

export async function deletePayRun(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/payroll/runs/${enc(fd)}`, { method: "DELETE" }), "Pay run deleted.", () => "/payroll/runs");
}

export async function finalisePayRun(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/payroll/runs/${enc(fd)}/finalise`, { method: "POST" }), "Pay run finalised.");
}

export async function reopenPayRun(_p: FormState, fd: FormData) {
  return run(() => erpFetch(`/api/payroll/runs/${enc(fd)}/reopen`, { method: "POST" }), "Pay run reopened as a draft.");
}

function paidBody(fd: FormData) {
  return { paidOn: text(fd, "paidOn"), method: text(fd, "method") ?? "Cash", reference: text(fd, "reference") };
}

export async function payAllPayslips(_p: FormState, fd: FormData): Promise<FormState> {
  return run(() => erpFetch(`/api/payroll/runs/${enc(fd)}/pay`, { method: "POST", body: paidBody(fd) }), "Salaries marked as paid.");
}

/** Payslip figures from the edit dialog. Recovery inputs are named "rec_<loanId>". */
export async function updatePayslip(_p: FormState, fd: FormData): Promise<FormState> {
  const recoveries: { loanId: string; amount: number }[] = [];
  for (const [key, value] of fd.entries()) {
    if (key.startsWith("rec_") && typeof value === "string") recoveries.push({ loanId: key.slice(4), amount: num0(value.trim() || null) });
  }
  return run(
    () =>
      erpFetch(`/api/payroll/runs/${enc(fd, "runId")}/payslips/${enc(fd)}`, {
        method: "PUT",
        body: {
          absentDays: num0(text(fd, "absentDays")),
          overtimeHours: num0(text(fd, "overtimeHours")),
          bonus: num0(text(fd, "bonus")),
          otherDeductions: num0(text(fd, "otherDeductions")),
          note: text(fd, "note"),
          recoveries: fd.get("hasRecoveries") === "1" ? recoveries : null,
        },
      }),
    "Payslip updated.",
  );
}

export async function payPayslip(_p: FormState, fd: FormData): Promise<FormState> {
  return run(
    () => erpFetch(`/api/payroll/runs/${enc(fd, "runId")}/payslips/${enc(fd)}/pay`, { method: "POST", body: paidBody(fd) }),
    "Salary marked as paid.",
  );
}

export async function unpayPayslip(_p: FormState, fd: FormData): Promise<FormState> {
  return run(() => erpFetch(`/api/payroll/runs/${enc(fd, "runId")}/payslips/${enc(fd)}/unpay`, { method: "POST" }), "Marked as unpaid.");
}
