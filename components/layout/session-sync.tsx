"use client";

import { useEffect } from "react";
import { useAppDispatch } from "@/lib/store/hooks";
import { sessionLoaded } from "@/lib/store/slices/session";
import type { Me } from "@/lib/types";

/**
 * Puts the user the server just loaded into the Redux store, so client components can
 * check permissions and read-only status with useAppSelector. Renders nothing.
 */
export function SessionSync({ user }: { user: Me }) {
  const dispatch = useAppDispatch();
  useEffect(() => {
    dispatch(sessionLoaded(user));
  }, [dispatch, user]);
  return null;
}
