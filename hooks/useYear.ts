"use client";

import { useSyncExternalStore } from "react";

/** Current year, client-side (avoids sync IO in the prerendered shell). */
export function useYear(fallback: number) {
  return useSyncExternalStore(
    () => () => {},
    () => new Date().getFullYear(),
    () => fallback,
  );
}
