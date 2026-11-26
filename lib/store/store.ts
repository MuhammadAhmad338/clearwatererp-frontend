import { combineSlices, configureStore, isAnyOf, type Middleware } from "@reduxjs/toolkit";
import {
  draftCleared,
  draftsReset,
  draftsRestored,
  draftsScopedTo,
  draftsSlice,
  lineAdded,
  lineChanged,
  lineRemoved,
  openingStockToggled,
} from "./slices/drafts";
import { sessionCleared, sessionLoaded, sessionSlice } from "./slices/session";
import { uiSlice } from "./slices/ui";

const rootReducer = combineSlices(sessionSlice, uiSlice, draftsSlice);
export type RootState = ReturnType<typeof rootReducer>;

export const DRAFTS_STORAGE_KEY = "clearwater:drafts";

const changesDrafts = isAnyOf(draftsRestored, lineAdded, lineChanged, lineRemoved, openingStockToggled, draftCleared, draftsScopedTo);

/**
 * Keeps drafts tied to the signed-in user and saved in localStorage.
 * (A plain middleware rather than RTK's listener middleware: that one generates random ids
 * when the store is created, and Next.js doesn't allow random values while prerendering.)
 */
function draftsPersistence(): Middleware<object, RootState> {
  // Saving waits until the saved draft has been read, so an early empty state can't overwrite it.
  let restored = false;

  return (api) => (next) => (action) => {
    const result = next(action);

    // Drafts belong to one user: re-scope them whenever the signed-in user is loaded.
    if (sessionLoaded.match(action)) api.dispatch(draftsScopedTo(action.payload.userId));

    // Signing out forgets the user and removes their saved drafts from this browser.
    if (sessionCleared.match(action)) {
      api.dispatch(draftsReset());
      if (typeof window !== "undefined") window.localStorage.removeItem(DRAFTS_STORAGE_KEY);
    }

    if (changesDrafts(action)) {
      if (draftsRestored.match(action)) restored = true;
      if (restored && typeof window !== "undefined") {
        try {
          window.localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(api.getState().drafts));
        } catch {
          // Storage full or blocked (private mode): drafts just won't survive a reload.
        }
      }
    }
    return result;
  };
}

/**
 * One store per browser tab (and per server render). Created by <StoreProvider>,
 * never as a module-level singleton, so server renders never share state between users.
 */
export function makeStore() {
  return configureStore({
    reducer: rootReducer,
    middleware: (getDefault) => getDefault().concat(draftsPersistence()),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
