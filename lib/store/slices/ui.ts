import { createSlice, nanoid, type PayloadAction } from "@reduxjs/toolkit";

export type Toast = { id: string; message: string; tone: "success" | "error" | "info" };

export type UiState = {
  /** Mobile navigation drawer. */
  mobileNavOpen: boolean;
  toasts: Toast[];
};

const initialState: UiState = { mobileNavOpen: false, toasts: [] };

export const uiSlice = createSlice({
  name: "ui",
  initialState,
  reducers: {
    mobileNavOpened(state) {
      state.mobileNavOpen = true;
    },
    mobileNavClosed(state) {
      state.mobileNavOpen = false;
    },
    toastShown: {
      reducer(state, action: PayloadAction<Toast>) {
        // Keep the newest few; older ones are dropped.
        state.toasts = [...state.toasts.slice(-3), action.payload];
      },
      prepare(message: string, tone: Toast["tone"] = "success") {
        return { payload: { id: nanoid(), message, tone } };
      },
    },
    toastDismissed(state, action: PayloadAction<string>) {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
  },
  selectors: {
    selectMobileNavOpen: (state) => state.mobileNavOpen,
    selectToasts: (state) => state.toasts,
  },
});

export const { mobileNavOpened, mobileNavClosed, toastShown, toastDismissed } = uiSlice.actions;
export const { selectMobileNavOpen, selectToasts } = uiSlice.selectors;
