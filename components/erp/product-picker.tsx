"use client";

import { useEffect, useId, useRef, useState } from "react";
import { searchProductOptions } from "@/app/actions/erp";
import { formatQty } from "@/lib/format";
import type { ProductOption } from "@/lib/types";

/** Search-as-you-type product picker for stock forms (stock items only). */
export function ProductPicker({
  value,
  onChange,
  invalid,
}: {
  value: ProductOption | null;
  onChange: (product: ProductOption | null) => void;
  invalid?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<ProductOption[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setLoading(true);
      const results = await searchProductOptions(query);
      if (!cancelled) {
        setOptions(results);
        setActive(0);
        setLoading(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [query, open]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => !boxRef.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const choose = (p: ProductOption) => {
    onChange(p);
    setOpen(false);
    setQuery("");
  };

  if (value) {
    return (
      <div className="flex min-h-[38px] items-center justify-between gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm">
        <span className="min-w-0">
          <span className="block truncate font-medium text-slate-900">{value.name}</span>
          <span className="block text-xs text-slate-500">
            <span className="font-mono">{value.sku}</span> · {formatQty(value.onHand)} {value.unitSymbol} on hand
          </span>
        </span>
        <button type="button" onClick={() => onChange(null)} className="text-xs font-semibold text-slate-500 hover:text-slate-800">
          Change
        </button>
      </div>
    );
  }

  return (
    <div ref={boxRef} className="relative">
      <input
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-invalid={invalid || undefined}
        value={query}
        placeholder="Search or scan a product…"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, options.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === "Enter") {
            // Scanners send Enter: pick the highlighted match instead of submitting the form.
            e.preventDefault();
            if (options[active]) choose(options[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm shadow-xs outline-none placeholder:text-slate-400 focus:ring-4 ${
          invalid ? "border-red-400 focus:ring-red-500/15" : "border-slate-300 focus:border-brand-500 focus:ring-brand-500/15"
        }`}
      />
      {open && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {loading && options.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-500">Searching…</li>
          ) : options.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-500">No stock items found.</li>
          ) : (
            options.map((p, i) => (
              <li
                key={p.id}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(p);
                }}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-3 py-2 text-sm ${i === active ? "bg-brand-50" : ""}`}
              >
                <span className="font-medium text-slate-900">{p.name}</span>
                <span className="block text-xs text-slate-500">
                  <span className="font-mono">{p.sku}</span> · {formatQty(p.onHand)} {p.unitSymbol} on hand
                </span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
