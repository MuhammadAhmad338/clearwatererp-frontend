import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPublicConfig } from "@/lib/auth";
import { supportContact } from "@/lib/format";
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

      <Suspense fallback={<div className="mx-auto mt-8 h-5 w-64 animate-pulse rounded bg-slate-100" />}>
        <GetAccountLink />
      </Suspense>
    </>
  );
}

async function GetAccountLink() {
  const config = await getPublicConfig();
  const linkClass = "font-semibold text-brand-600 hover:text-brand-700";

  if (config.registrationEnabled) {
    return (
      <p className="mt-8 text-center text-sm text-slate-600">
        New to ClearwaterERP?{" "}
        <Link href="/register" className={linkClass}>
          Create a company account
        </Link>
      </p>
    );
  }

  const contact = supportContact(config);
  return (
    <p className="mt-8 text-center text-sm text-slate-600">
      Need an account?{" "}
      {contact ? (
        <a href={contact.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
          Contact us on {contact.label.startsWith("WhatsApp") ? "WhatsApp" : "email"}
        </a>
      ) : (
        <Link href="/register" className={linkClass}>
          Find out how to get started
        </Link>
      )}
    </p>
  );
}
