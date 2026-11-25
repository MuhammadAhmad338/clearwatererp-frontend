import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/auth";
import { ForcedPasswordForm } from "./forced-password-form";

export const metadata: Metadata = { title: "Set your password" };

export default function ChangePasswordPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Set your own password</h1>
      <Suspense fallback={<div className="mt-8 h-96 animate-pulse rounded-lg bg-slate-100" />}>
        <Gate />
      </Suspense>
      <form action={logout} className="mt-8 text-center">
        <button type="submit" className="text-sm font-medium text-slate-500 hover:text-slate-700">
          Sign out
        </button>
      </form>
    </>
  );
}

async function Gate() {
  const user = await getCurrentUser();
  // Only for logins that still have a temporary password; everyone else changes it from /account.
  if (!user.mustChangePassword) redirect("/dashboard");

  return (
    <>
      <p className="mt-1.5 text-sm text-slate-600">
        Hi {user.fullName.split(" ")[0]}, your <span className="font-medium">{user.companyName}</span> account was
        created with a temporary password. Choose a new one that only you know before continuing.
      </p>
      <div className="mt-8">
        <ForcedPasswordForm email={user.email} />
      </div>
    </>
  );
}
