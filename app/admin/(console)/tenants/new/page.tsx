import type { Metadata } from "next";
import Link from "next/link";
import { CreateTenantForm } from "./create-tenant-form";

export const metadata: Metadata = { title: "New company" };

export default function NewCompanyPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <Link href="/admin" className="text-sm font-medium text-slate-500 hover:text-slate-700">
          ← Companies
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">New company</h1>
        <p className="mt-1 text-sm text-slate-600">
          Create a customer workspace and its owner login after they&apos;ve paid. Send them the login on WhatsApp.
        </p>
      </div>
      <CreateTenantForm />
    </div>
  );
}
