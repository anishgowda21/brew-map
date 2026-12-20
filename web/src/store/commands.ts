import { create } from "zustand";
import type { CmdFilters, CmdSortKey } from "../commands";

export const useCmdStore = create<CmdFilters>()(() => ({
  query: "",
  conflictsOnly: false,
  unlinkedOnly: false,
  sort: { key: "name", dir: 1 },
}));

const set = useCmdStore.setState;

export const cmdActions = {
  setQuery: (query: string) => set({ query }),
  toggleConflicts: () => set((s) => ({ conflictsOnly: !s.conflictsOnly })),
  toggleUnlinked: () => set((s) => ({ unlinkedOnly: !s.unlinkedOnly })),
  toggleSort: (key: CmdSortKey) =>
    set((s) => ({
      sort: { key, dir: s.sort.key === key && s.sort.dir === 1 ? -1 : 1 },
    })),
  clear: () => set({ query: "", conflictsOnly: false, unlinkedOnly: false }),
};
