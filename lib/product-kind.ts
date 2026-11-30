// Product kinds: what a stock item is for. Plain module so server and client components can use it.
import type { ProductKind } from "./types";

export const KIND_LABELS: Record<ProductKind, string> = {
  RawMaterial: "Raw material",
  FinishedGood: "Finished good",
  TradingGood: "Trading good",
};

export const KIND_HINTS: Record<ProductKind, string> = {
  RawMaterial: "Bought and used in production (timber, hinges, glue).",
  FinishedGood: "Made in your factory and sold.",
  TradingGood: "Bought and sold as is.",
};

/** The "Products" side of inventory: things you sell. */
export const SELLABLE_KINDS: ProductKind[] = ["FinishedGood", "TradingGood"];
/** What purchase documents usually buy. */
export const PURCHASED_KINDS: ProductKind[] = ["RawMaterial", "TradingGood"];

/** Stock-page filter: "products" | "raw" → kinds for the API. */
export const KIND_GROUPS = {
  products: SELLABLE_KINDS,
  raw: ["RawMaterial"] as ProductKind[],
} as const;
export type KindGroup = keyof typeof KIND_GROUPS;

export const KIND_GROUP_OPTIONS = [
  { value: "", label: "All items" },
  { value: "products", label: "Products" },
  { value: "raw", label: "Raw materials" },
];

/** Where a product's list lives. */
export function listHrefFor(kind: ProductKind | null) {
  return kind === "RawMaterial" ? { href: "/raw-materials", label: "Raw materials" } : { href: "/products", label: "Products" };
}
