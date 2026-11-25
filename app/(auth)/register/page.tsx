import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPublicConfig } from "@/lib/auth";
import { supportContact } from "@/lib/format";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create your company" };

export default function RegisterPage() {
  return (
    <>
      <Suspense fallback={<div className="h-96 animate-pulse rounded-lg bg-slate-100" />}>
        <RegisterGate />
      </Suspense>

      <p className="mt-8 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </>
  );
}

/** Self sign-up can be switched off in the API (Registration:Enabled). */
async function RegisterGate() {
  const config = await getPublicConfig();

  if (!config.registrationEnabled) {
    const contact = supportContact(config);
    return (
      <>
        <h1 className="text-2xl font-semibold tracking-tight">Get ClearwaterERP for your company</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Accounts are set up personally by our team. Message us and we&apos;ll create your company workspace and send
          you a login.
        </p>
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <ol className="space-y-3 text-sm text-slate-700">
            <li><span className="font-semibold text-brand-700">1.</span> Contact us with your company name and plan.</li>
            <li><span className="font-semibold text-brand-700">2.</span> We set up your workspace and send your login.</li>
            <li><span className="font-semibold text-brand-700">3.</span> Sign in and choose your own password.</li>
          </ol>
          {contact ? (
            <a
              href={contact.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 flex w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              Contact us · {contact.label}
            </a>
          ) : (
            <p className="mt-5 rounded-lg bg-slate-50 px-3 py-2.5 text-center text-sm text-slate-600">
              Contact the ClearwaterERP team to get an account.
            </p>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Create your company</h1>
      <p className="mt-1.5 text-sm text-slate-600">
        Set up a workspace for your business. You&apos;ll be its owner and can invite your team later.
      </p>
      <div className="mt-8">
        <RegisterForm />
      </div>
    </>
  );
}
