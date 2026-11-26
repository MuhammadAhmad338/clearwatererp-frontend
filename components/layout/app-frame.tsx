"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { MenuIcon, XIcon } from "@/components/icons";
import { LogoMark } from "@/components/logo";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { mobileNavClosed, mobileNavOpened, selectMobileNavOpen } from "@/lib/store/slices/ui";

/** Responsive shell: fixed sidebar on desktop, slide-over drawer on mobile. */
export function AppFrame({
  sidebar,
  topbar,
  banner,
  children,
}: {
  sidebar: ReactNode;
  topbar: ReactNode;
  /** Optional full-width notice under the header (e.g. subscription status). */
  banner?: ReactNode;
  children: ReactNode;
}) {
  // Drawer state lives in the ui slice. Reading the URL here would make every dynamic page wait
  // for the request, so the drawer closes when a link inside it is clicked instead.
  const open = useAppSelector(selectMobileNavOpen);
  const dispatch = useAppDispatch();
  const setOpen = (value: boolean) => dispatch(value ? mobileNavOpened() : mobileNavClosed());

  const brand = (
    <Link href="/dashboard" className="flex items-center gap-2.5 px-2">
      <LogoMark className="size-8" />
      <span className="text-[15px] font-semibold tracking-tight text-slate-900">ClearwaterERP</span>
    </Link>
  );

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center px-4">{brand}</div>
        <div className="flex-1 overflow-y-auto px-3 pb-6">{sidebar}</div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
          <aside
            className="absolute inset-y-0 left-0 flex w-72 flex-col bg-white shadow-xl"
            onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
          >
            <div className="flex h-16 items-center justify-between px-4">
              {brand}
              <button
                onClick={() => setOpen(false)}
                className="rounded-md p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation"
              >
                <XIcon className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-3 pb-6">{sidebar}</div>
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-6">
          <button
            onClick={() => setOpen(true)}
            className="-ml-1 rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Open navigation"
          >
            <MenuIcon className="size-5" />
          </button>
          <div className="flex flex-1 items-center justify-end gap-3">{topbar}</div>
        </header>
        {banner}
        <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
