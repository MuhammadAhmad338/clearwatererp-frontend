import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoMark } from "@/components/logo";
import { AdminLoginForm } from "./admin-login-form";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 px-6 py-12">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-xl">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-9" />
          <div>
            <p className="text-[15px] font-semibold leading-tight tracking-tight">ClearwaterERP</p>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Platform admin</p>
          </div>
        </div>
        <h1 className="mt-8 text-xl font-semibold tracking-tight">Sign in to the admin console</h1>
        <p className="mt-1 text-sm text-slate-600">Manage companies, plans and subscriptions.</p>
        <div className="mt-6">
          <Suspense fallback={<div className="h-60 animate-pulse rounded-lg bg-slate-100" />}>
            <AdminLoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
