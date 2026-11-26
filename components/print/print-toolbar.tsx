"use client";

import { useEffect, useState } from "react";

/**
 * Bar above a printable document (hidden on paper). "Download PDF" uses the browser's own
 * "Save as PDF", so the PDF looks exactly like the printout and needs no extra library.
 * The page title becomes the suggested file name.
 */
export function PrintToolbar({ fileName, backHref }: { fileName: string; backHref: string }) {
  const [pdfHint, setPdfHint] = useState(false);

  useEffect(() => {
    const previous = document.title;
    document.title = fileName;
    return () => {
      document.title = previous;
    };
  }, [fileName]);

  const btn = "rounded-lg px-4 py-2 text-sm font-semibold shadow-sm transition";

  return (
    <div className="mx-auto mb-4 flex w-full max-w-[210mm] flex-wrap items-center justify-between gap-3 px-4 print:hidden sm:px-0">
      <a href={backHref} className="text-sm font-medium text-slate-600 hover:text-slate-900">
        ← Back
      </a>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setPdfHint(true);
            window.print();
          }}
          className={`${btn} bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50`}
        >
          Download PDF
        </button>
        <button type="button" onClick={() => window.print()} className={`${btn} bg-brand-600 text-white hover:bg-brand-700`}>
          Print
        </button>
      </div>
      {pdfHint && (
        <p className="w-full rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-800">
          In the print dialog, choose <span className="font-semibold">“Save as PDF”</span> as the destination (printer), then save.
        </p>
      )}
    </div>
  );
}
