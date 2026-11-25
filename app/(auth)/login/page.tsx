import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
      <p className="mt-1.5 text-sm text-slate-600">Sign in to your company workspace.</p>

      <div className="mt-8">
        <Suspense fallback={<div className="h-72 animate-pulse rounded-lg bg-slate-100" />}>
          <LoginForm />
        </Suspense>
      </div>

      <p className="mt-8 text-center text-sm text-slate-600">
        New to ClearwaterERP?{" "}
        <Link href="/register" className="font-semibold text-brand-600 hover:text-brand-700">
          Create a company account
        </Link>
      </p>
    </>
  );
}
