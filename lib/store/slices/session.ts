import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { Me } from "@/lib/types";

/**
 * The signed-in company user, as last loaded on the server (GET /api/auth/me).
 * Synced into the store by <SessionSync>; null until then and on auth pages.
 * Only for UI decisions: the API still checks every request.
 */
export type SessionState = { user: Me | null };

const initialState: SessionState = { user: null };

export const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    sessionLoaded(state, action: PayloadAction<Me>) {
      state.user = action.payload;
    },
    sessionCleared(state) {
      state.user = null;
    },
  },
  selectors: {
    selectUser: (state) => state.user,
    selectTenantId: (state) => state.user?.tenantId ?? null,
    /** Expired subscriptions are read-only; the API rejects writes with 402. */
    selectIsReadOnly: (state) => state.user?.subscriptionStatus === "Expired",
    selectCan: (state, permission: string) => !!state.user?.permissions.includes(permission),
  },
});

export const { sessionLoaded, sessionCleared } = sessionSlice.actions;
export const { selectUser, selectTenantId, selectIsReadOnly, selectCan } = sessionSlice.selectors;
