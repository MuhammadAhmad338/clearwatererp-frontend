"use server";

import { refresh } from "next/cache";
import { redirect, unstable_rethrow } from "next/navigation";
import { ApiError } from "@/lib/api";
import { erpFetch } from "@/lib/erp";
import type { Cheque, FormState } from "@/lib/types";

// ---------- helpers ----------

function text(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  const s = typeof v === "string" ? v.trim() : "";
  return s === "" ? null : s;
}
const req = (fd: FormData, key: string) => text(fd, key) ?? "";
const enc = (fd: FormData, key = "id") => encodeURIComponent(req(fd, key));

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

/** Fields shared by create and update. Returns field errors for what the API would reject anyway, before the round trip. */
function chequeBody(fd: FormData) {
  const fieldErrors: Record<string, string[]> = {};
  if (!text(fd, "partyId")) fieldErrors.partyId = ["Choose who the cheque is from / to."];
  if (!text(fd, "chequeNumber")) fieldErrors.chequeNumber = ["Enter the cheque number."];
  if (!text(fd, "bankName")) fieldErrors.bankName = ["Enter the bank."];
  if (!text(fd, "chequeDate")) fieldErrors.chequeDate = ["Enter the date written on the cheque."];
  const amount = Number(req(fd, "amount"));
  if (!(amount > 0)) fieldErrors.amount = ["Enter an amount greater than zero."];
  return {
    fieldErrors,
    body: {
      partyId: req(fd, "partyId"),
      chequeNumber: req(fd, "chequeNumber"),
      bankName: req(fd, "bankName"),
      branchName: text(fd, "branchName"),
      chequeDate: text(fd, "chequeDate"),
      issueDate: text(fd, "issueDate"),
      amount,
      note: text(fd, "note"),
    },
  };
}

// ---------- register ----------

export async function createCheque(_p: FormState, fd: FormData): Promise<FormState> {
  const direction = text(fd, "direction");
  const { fieldErrors, body } = chequeBody(fd);
  if (direction !== "Received" && direction !== "Issued") fieldErrors.direction = ["Choose received or issued."];
  if (Object.keys(fieldErrors).length) return { message: "Please fix the highlighted fields.", fieldErrors };
  return run(
    () => erpFetch<Cheque>("/api/cheques", { method: "POST", body: { ...body, direction } }),
    "Cheque recorded.",
    (cheque) => `/cheques/${cheque.id}`,
  );
}

export async function updateCheque(_p: FormState, fd: FormData): Promise<FormState> {
  const { fieldErrors, body } = chequeBody(fd);
  if (!text(fd, "issueDate")) fieldErrors.issueDate = ["Enter the date it was received / issued."];
  if (Object.keys(fieldErrors).length) return { message: "Please fix the highlighted fields.", fieldErrors };
  return run(() => erpFetch<Cheque>(`/api/cheques/${enc(fd)}`, { method: "PUT", body }), "Cheque updated.");
}

// ---------- lifecycle ----------

export async function depositCheque(_p: FormState, fd: FormData): Promise<FormState> {
  return run(
    () =>
      erpFetch(`/api/cheques/${enc(fd)}/deposit`, {
        method: "POST",
        body: { date: text(fd, "date"), depositAccount: text(fd, "depositAccount"), note: text(fd, "note") },
      }),
    "Cheque deposited.",
  );
}

export async function clearCheque(_p: FormState, fd: FormData): Promise<FormState> {
  return run(
    () => erpFetch(`/api/cheques/${enc(fd)}/clear`, { method: "POST", body: { date: text(fd, "date"), note: text(fd, "note") } }),
    "Cheque cleared and the payment recorded.",
  );
}

export async function bounceCheque(_p: FormState, fd: FormData): Promise<FormState> {
  if (!text(fd, "reason")) return { message: "Enter the reason.", fieldErrors: { reason: ["Enter the reason from the bank's memo."] } };
  return run(
    () => erpFetch(`/api/cheques/${enc(fd)}/bounce`, { method: "POST", body: { date: text(fd, "date"), reason: req(fd, "reason") } }),
    "Cheque marked as bounced.",
  );
}

export async function cancelCheque(_p: FormState, fd: FormData): Promise<FormState> {
  if (!text(fd, "reason")) return { message: "Enter the reason.", fieldErrors: { reason: ["Say why it's cancelled."] } };
  return run(
    () => erpFetch(`/api/cheques/${enc(fd)}/cancel`, { method: "POST", body: { date: text(fd, "date"), reason: req(fd, "reason") } }),
    "Cheque cancelled.",
  );
}
