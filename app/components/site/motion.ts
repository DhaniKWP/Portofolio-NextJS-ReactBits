"use client";

import { useSyncExternalStore } from "react";

/** Satu saklar untuk semua animasi di halaman: dunia game dan animasi CSS. */
let paused = false;
const listeners = new Set<() => void>();

export function setPaused(value: boolean) {
  paused = value;
  document.documentElement.dataset.gerak = value ? "jeda" : "jalan";
  listeners.forEach((f) => f());
}

export function usePaused() {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => paused,
    () => false,
  );
}
