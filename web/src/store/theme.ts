import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "light" | "dark";

interface ThemeState {
  theme: Theme;
  toggle: () => void;
}

const system = (): Theme =>
  matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: system(),
      toggle: () =>
        set((s) => ({ theme: s.theme === "dark" ? "light" : "dark" })),
    }),
    { name: "brew-map:theme", partialize: (s) => ({ theme: s.theme }) },
  ),
);

const apply = (t: Theme) => {
  document.documentElement.dataset.theme = t;
};

/** Call once at startup: applies the saved theme and keeps <html> in sync. */
export function initTheme() {
  apply(useThemeStore.getState().theme);
  useThemeStore.subscribe((s) => apply(s.theme));
}
