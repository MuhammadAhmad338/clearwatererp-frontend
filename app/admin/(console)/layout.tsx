import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { adminLogout } from "@/app/actions/admin";
import { LogoutIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import { getAdminProfile } from "@/lib/admin";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin · ClearwaterERP" },
  robots: { index: false },
};

export default function AdminConsoleLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 bg-slate-900 text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:px-6 lg:px-8">
          <Link href="/admin" className="flex items-center gap-2.5">
            <LogoMark className="size-8" />
            <span className="text-[15px] font-semibold tracking-tight">ClearwaterERP</span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-200">
              Admin
            </span>
          </Link>
          <nav className="hidden gap-1 text-sm sm:flex">
            <Link href="/admin" className="rounded-md px-3 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white">
              Companies
            </Link>
            <Link href="/admin/tenants/new" className="rounded-md px-3 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white">
              New company
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <Suspense fallback={null}>
              <AdminName />
            </Suspense>
            <form action={adminLogout}>
              <button
                type="submit"
                className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <LogoutIcon className="size-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}

async function AdminName() {
  const profile = await getAdminProfile();
  if (!profile) return null;
  return (
    <span className="hidden text-right md:block">
      <span className="block text-sm font-medium leading-tight">{profile.fullName}</span>
      <span className="block text-xs leading-tight text-slate-400">{profile.email}</span>
    </span>
  );
}
