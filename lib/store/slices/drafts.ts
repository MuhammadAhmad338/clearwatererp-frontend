import { createSlice, nanoid, type PayloadAction } from "@reduxjs/toolkit";
import type { ProductOption } from "@/lib/types";

/**
 * Unposted stock documents. Kept while the user moves around the app and saved to
 * localStorage per signed-in user (see store.ts), so a half-entered stock count survives a reload.
 */
export type DraftLine = {
  key: string;
  product: ProductOption | null;
  direction: "add" | "remove";
  quantity: string;
  unitCost: string;
};

export type StockDraft = { lines: DraftLine[]; isOpeningStock: boolean };
export type DraftKind = "adjust" | "transfer";

export type DraftsState = {
  /** User the drafts belong to; drafts of anyone else are discarded. */
  ownerId: string | null;
  /** True once localStorage has been read (forms wait for it before applying URL presets). */
  restored: boolean;
  stock: Record<DraftKind, StockDraft>;
};

/** A blank line. Pass a fixed key for initial state: random values aren't allowed while Next prerenders. */
export const newLine = (key: string = nanoid()): DraftLine => ({ key, product: null, direction: "add", quantity: "", unitCost: "" });
const emptyDraft = (key?: string): StockDraft => ({ lines: [newLine(key)], isOpeningStock: false });

const initialState: DraftsState = {
  ownerId: null,
  restored: false,
  stock: { adjust: emptyDraft("adjust-0"), transfer: emptyDraft("transfer-0") },
};

export const draftsSlice = createSlice({
  name: "drafts",
  initialState,
  reducers: {
    /**
     * Loaded from localStorage after the page mounts (null = nothing saved).
     * Ignored if it belongs to someone other than the user already signed in.
     */
    draftsRestored(state, action: PayloadAction<DraftsState | null>) {
      const saved = action.payload;
      if (!saved || (state.ownerId && saved.ownerId !== state.ownerId)) {
        state.restored = true;
        return;
      }
      return { ...saved, restored: true };
    },
    /** Called with the signed-in user; wipes drafts that belong to anyone else. */
    draftsScopedTo(state, action: PayloadAction<string>) {
      if (state.ownerId !== action.payload) return { ...initialState, ownerId: action.payload, restored: state.restored };
    },
    /** Sign-out. */
    draftsReset(state) {
      return { ...initialState, restored: state.restored };
    },
    lineAdded(state, action: PayloadAction<DraftKind>) {
      state.stock[action.payload].lines.push(newLine());
    },
    lineChanged(state, action: PayloadAction<{ kind: DraftKind; key: string; changes: Partial<Omit<DraftLine, "key">> }>) {
      const line = state.stock[action.payload.kind].lines.find((l) => l.key === action.payload.key);
      if (line) Object.assign(line, action.payload.changes);
    },
    lineRemoved(state, action: PayloadAction<{ kind: DraftKind; key: string }>) {
      const draft = state.stock[action.payload.kind];
      draft.lines = draft.lines.filter((l) => l.key !== action.payload.key);
      if (draft.lines.length === 0) draft.lines.push(newLine());
    },
    openingStockToggled(state, action: PayloadAction<{ kind: DraftKind; value: boolean }>) {
      state.stock[action.payload.kind].isOpeningStock = action.payload.value;
    },
    /** After a successful post. */
    draftCleared(state, action: PayloadAction<DraftKind>) {
      state.stock[action.payload] = emptyDraft();
    },
  },
  selectors: {
    selectStockDraft: (state, kind: DraftKind) => state.stock[kind],
    selectDraftsRestored: (state) => state.restored,
    /** Lines with a product chosen, i.e. work the user would lose. */
    selectDraftLineCount: (state, kind: DraftKind) => state.stock[kind].lines.filter((l) => l.product).length,
  },
});

export const { draftsRestored, draftsScopedTo, draftsReset, lineAdded, lineChanged, lineRemoved, openingStockToggled, draftCleared } =
  draftsSlice.actions;
export const { selectStockDraft, selectDraftsRestored, selectDraftLineCount } = draftsSlice.selectors;
