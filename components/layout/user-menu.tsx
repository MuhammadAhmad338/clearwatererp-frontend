"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon, KeyIcon, LogoutIcon } from "@/components/icons";
import { initials } from "@/lib/format";
import { useAppDispatch } from "@/lib/store/hooks";
import { sessionCleared } from "@/lib/store/slices/session";

type Props = { fullName: string; email: string; role: string; companyName: string };

export function UserMenu({ fullName, email, role, companyName }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 transition hover:bg-slate-100"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white">
          {initials(fullName)}
        </span>
        <span className="hidden text-left sm:block">
          <span className="block text-sm font-medium leading-tight text-slate-900">{fullName}</span>
          <span className="block text-xs leading-tight text-slate-500">{companyName}</span>
        </span>
        <ChevronDownIcon className="size-4 text-slate-400" />
      </button>

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="truncate text-sm font-medium text-slate-900">{fullName}</p>
            <p className="truncate text-xs text-slate-500">{email}</p>
            <span className="mt-2 inline-block rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">{role}</span>
          </div>
          <div className="p-1.5">
            <Link
              href="/account"
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              <KeyIcon className="size-4 text-slate-400" />
              Account & password
            </Link>
            {/* Clearing the store also removes this user's saved drafts from the browser.
                A plain GET to the /logout route (not a server action), so signing out also works
                when the session cookie has already expired: an action would be redirected to
                /login by the proxy and fail with "An unexpected response was received from the server". */}
            <form action="/logout" method="get" onSubmit={() => dispatch(sessionCleared())}>
              <button
                type="submit"
                role="menuitem"
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <LogoutIcon className="size-4" />
                Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
