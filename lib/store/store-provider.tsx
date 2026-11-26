"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { draftsRestored, type DraftsState } from "./slices/drafts";
import { DRAFTS_STORAGE_KEY, makeStore } from "./store";

function readSavedDrafts(): DraftsState | null {
  try {
    const raw = window.localStorage.getItem(DRAFTS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DraftsState;
    // Ignore anything that doesn't look like our shape (old versions, manual edits).
    return parsed && typeof parsed === "object" && parsed.stock?.adjust?.lines && parsed.stock?.transfer?.lines ? parsed : null;
  } catch {
    return null;
  }
}

/** Creates the Redux store once per tab and restores saved drafts after mounting. */
export function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(makeStore);

  // After hydration, so the first client render matches the server HTML.
  useEffect(() => {
    store.dispatch(draftsRestored(readSavedDrafts()));
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
