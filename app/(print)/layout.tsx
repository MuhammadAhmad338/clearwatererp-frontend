import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false } };

/** Printable documents: no app sidebar or menus, just the page on a grey desk (white on paper). */
export default function PrintLayout({ children }: LayoutProps<"/">) {
  return <div className="min-h-screen bg-slate-200/70 py-6 print:bg-white print:py-0">{children}</div>;
}
 