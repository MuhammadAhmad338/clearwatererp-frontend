import "./globals.css";
import type { Metadata } from "next";
import localFont from "next/font/local";
import { Geist_Mono } from "next/font/google";
import { Toaster } from "@/components/layout/toaster";
import { StoreProvider } from "@/lib/store/store-provider";

// Self-hosted (latin subset, variable weight 100–1000). next/font/google has no fallback
// metrics for Google Sans Flex yet and warns on every compile; with a local file Next
// computes the fallback metrics from the font itself.
const googleSansFlex = localFont({
  src: "./fonts/GoogleSansFlex-latin.woff2",
  weight: "100 1000",
  style: "normal",
  display: "swap",
  variable: "--font-google-sans-flex"
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "ClearwaterERP", template: "%s · ClearwaterERP" },
  description: "Inventory, customers, suppliers and finance for growing companies.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${googleSansFlex.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <StoreProvider>
          {children}
          <Toaster />
        </StoreProvider>
      </body>
    </html>
  );
}
