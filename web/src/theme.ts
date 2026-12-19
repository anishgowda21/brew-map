import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
const KEY = "brew-map-theme";

function initial(): Theme {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* storage unavailable */
  }
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

let current: Theme = initial();
const listeners = new Set<() => void>();

export function applyTheme() {
  document.documentElement.dataset.theme = current;
}

export function toggleTheme() {
  current = current === "dark" ? "light" : "dark";
  applyTheme();
  try {
    localStorage.setItem(KEY, current);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
  );
}
