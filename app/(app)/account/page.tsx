import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import { initials } from "@/lib/format";
import { ChangePasswordForm } from "./change-password-form";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
        <p className="mt-1 text-sm text-slate-600">Your profile and sign-in security.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <header className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold">Profile</h2>
        </header>
        <Suspense fallback={<div className="m-6 h-24 animate-pulse rounded-lg bg-slate-100" />}>
          <Profile />
        </Suspense>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <header className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-semibold">Change password</h2>
          <p className="text-sm text-slate-500">Use at least 8 characters with a letter and a number.</p>
        </header>
        <div className="px-6 py-6">
          <ChangePasswordForm />
        </div>
      </section>
    </div>
  );
}

async function Profile() {
  const user = await getCurrentUser();
  const rows = [
    ["Full name", user.fullName],
    ["Email", user.email],
    ["Company", user.companyName],
    ["Role", user.role],
    ["Plan", user.plan],
  ];

  return (
    <div className="flex flex-col gap-6 px-6 py-6 sm:flex-row">
      <span className="flex size-16 shrink-0 items-center justify-center rounded-full bg-brand-600 text-lg font-semibold text-white">
        {initials(user.fullName)}
      </span>
      <dl className="grid flex-1 gap-x-6 gap-y-4 sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</dt>
            <dd className="mt-0.5 truncate text-sm text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
