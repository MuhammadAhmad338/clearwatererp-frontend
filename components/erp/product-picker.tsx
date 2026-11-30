"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { searchProductOptions } from "@/app/actions/erp";
import { formatQty } from "@/lib/format";
import { KIND_LABELS } from "@/lib/product-kind";
import type { ProductKind, ProductOption } from "@/lib/types";

/** A typed code/name that clearly means one product: exact SKU or name, or the only search result. */
function exactMatch(text: string, options: ProductOption[]) {
  const t = text.trim().toLowerCase();
  if (!t) return null;
  return options.find((p) => p.sku.toLowerCase() === t || p.name.toLowerCase() === t) ?? (options.length === 1 ? options[0] : null);
}

/**
 * Search-as-you-type product picker. Stock items only, unless `includeServices` (purchase lines).
 * Typing alone doesn't select a product: pick from the list, press Enter, or leave the box when the
 * text matches exactly one product.
 */
export function ProductPicker({
  value,
  onChange,
  invalid,
  includeServices = false,
  onTextChange,
  prefer,
  preferLabel,
}: {
  value: ProductOption | null;
  onChange: (product: ProductOption | null) => void;
  invalid?: boolean;
  includeServices?: boolean;
  /** Reports text typed but not (yet) picked, so the form can flag the line. */
  onTextChange?: (text: string) => void;
  /** Kinds listed by default (e.g. raw materials on purchases). "Show all items" lifts it; nothing is blocked. */
  prefer?: ProductKind[];
  /** What the preferred list is called, e.g. "raw materials". */
  preferLabel?: string;
}) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<ProductOption[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const narrowed = !!prefer?.length && !showAll;
  const kinds = narrowed ? prefer! : [];
  const kindsKey = kinds.join(",");
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      setLoading(true);
      const results = await searchProductOptions(query, includeServices, kindsKey ? (kindsKey.split(",") as ProductKind[]) : []);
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
  }, [query, open, includeServices, kindsKey]);

  const setText = (text: string) => {
    setQuery(text);
    onTextChange?.(text);
  };

  const choose = (p: ProductOption) => {
    onChange(p);
    setOpen(false);
    setText("");
  };

  // Leaving the box with text: select it if it clearly means one product (fresh search, so a
  // fast typist isn't matched against results for an older query).
  const resolveTypedText = async () => {
    setOpen(false);
    const text = query.trim();
    if (!text) return;
    // A scanned barcode or typed SKU can be any item: fall back to everything when the preferred kinds don't have it.
    let match = exactMatch(text, await searchProductOptions(text, includeServices, kinds));
    if (!match && kinds.length) match = exactMatch(text, await searchProductOptions(text, includeServices));
    if (match) choose(match);
  };

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (open && !boxRef.current?.contains(e.target as Node)) void resolveTypedText();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  });

  if (value) {
    return (
      <div className="flex min-h-[38px] items-center justify-between gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm">
        <span className="min-w-0">
          <span className="block truncate font-medium text-slate-900">{value.name}</span>
          <span className="block text-xs text-slate-500">
            <span className="font-mono">{value.sku}</span> ·{" "}
            {value.type === "Service"
              ? "Service"
              : prefer?.length && value.kind && !prefer.includes(value.kind)
                ? `${KIND_LABELS[value.kind]} · ${formatQty(value.onHand)} ${value.unitSymbol} on hand`
                : Number.isFinite(value.onHand)
                ? `${formatQty(value.onHand)} ${value.unitSymbol} on hand`
                : value.unitSymbol}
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
          setText(e.target.value);
          setOpen(true);
        }}
        onBlur={(e) => {
          // Tabbing away (a click on the list keeps focus via preventDefault).
          if (!boxRef.current?.contains(e.relatedTarget as Node)) void resolveTypedText();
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
            else void resolveTypedText();
          } else if (e.key === "Escape") {
            setOpen(false);
          }
        }}
        className={`block w-full rounded-lg border bg-white px-3 py-2 text-sm shadow-xs outline-none placeholder:text-slate-400 focus:ring-4 ${
          invalid ? "border-red-400 focus:ring-red-500/15" : "border-slate-300 focus:border-brand-500 focus:ring-brand-500/15"
        }`}
      />
      {/* Typed but not picked: say so, instead of looking like a filled-in product. */}
      {!open && query.trim() && (
        <p className={`mt-1 text-xs ${invalid ? "text-red-600" : "text-amber-700"}`}>Not selected. Choose a product from the list.</p>
      )}
      {open && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          {loading && options.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-500">Searching…</li>
          ) : options.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-500">
              {narrowed ? `No ${preferLabel ?? "matching items"} found.` : includeServices ? "No products found." : "No stock items found."}{" "}
              <Link
                href="/products/new"
                target="_blank"
                onMouseDown={(e) => e.preventDefault()}
                className="font-semibold text-brand-600 hover:text-brand-700"
              >
                Create a new product ↗
              </Link>
            </li>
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
                  <span className="font-mono">{p.sku}</span> ·{" "}
                  {p.type === "Service" ? "Service" : `${formatQty(p.onHand)} ${p.unitSymbol} on hand`}
                  {showAll && p.kind && ` · ${KIND_LABELS[p.kind]}`}
                </span>
              </li>
            ))
          )}
          {!!prefer?.length && (
            <li className="border-t border-slate-100 px-3 py-1.5 text-xs text-slate-500">
              {showAll ? "Showing all items." : `Showing ${preferLabel ?? "suggested items"}.`}{" "}
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setShowAll((v) => !v);
                }}
                className="font-semibold text-brand-600 hover:text-brand-700"
              >
                {showAll ? `Only ${preferLabel ?? "suggested"}` : "Show all items"}
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
