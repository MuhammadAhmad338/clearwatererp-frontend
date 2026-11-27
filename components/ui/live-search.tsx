"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

const DEBOUNCE_MS = 350;

/**
 * Search box for list filters that updates the results as you type (after a short pause),
 * keeping the other filters and going back to page 1. Enter / the filter bar's Apply still work.
 */
export function LiveSearchInput({ name, defaultValue = "", placeholder, className }: { name: string; defaultValue?: string; placeholder: string; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [value, setValue] = useState(defaultValue);
  const [lastDefault, setLastDefault] = useState(defaultValue);
  const [pending, startTransition] = useTransition();

  // The search changed from outside the box (Clear, the barcode box's fallback, back button):
  // show it. Results from our own typing come back equal to what's typed, so nothing jumps.
  if (defaultValue !== lastDefault) {
    setLastDefault(defaultValue);
    if (defaultValue !== value.trim()) setValue(defaultValue);
  }
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const apply = (next: string) => {
    const q = new URLSearchParams(searchParams.toString());
    const trimmed = next.trim();
    if ((q.get(name) ?? "") === trimmed) return;
    if (trimmed) q.set(name, trimmed);
    else q.delete(name);
    q.delete("page");
    const s = q.toString();
    startTransition(() => router.replace(s ? `${pathname}?${s}` : pathname, { scroll: false }));
  };

  return (
    <span className="relative block">
      <input
        type="search"
        name={name}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        onChange={(e) => {
          setValue(e.target.value);
          if (timer.current) clearTimeout(timer.current);
          const next = e.target.value;
          timer.current = setTimeout(() => apply(next), DEBOUNCE_MS);
        }}
        className={className}
      />
      {pending && (
        <span className="pointer-events-none absolute right-8 top-1/2 size-3.5 -translate-y-1/2 animate-spin rounded-full border-2 border-slate-300 border-t-brand-500" aria-hidden />
      )}
    </span>
  );
}
