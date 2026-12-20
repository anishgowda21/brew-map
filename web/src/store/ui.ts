import { create } from "zustand";
import type {
  Filters,
  ProvidesFilter,
  SortKey,
  StatusFilter,
  TypeFilter,
} from "../search";

export const useUiStore = create<Filters>()(() => ({
  query: "",
  status: "all",
  type: "all",
  provides: "all",
  sort: { key: "name", dir: 1 },
}));

const set = useUiStore.setState;

export const uiActions = {
  setQuery: (query: string) => set({ query }),
  setStatus: (status: StatusFilter) => set({ status }),
  setType: (type: TypeFilter) => set({ type }),
  setProvides: (provides: ProvidesFilter) => set({ provides }),

  toggleSort: (key: SortKey) =>
    set((s) =>
      s.sort.key === key
        ? { sort: { key, dir: s.sort.dir === 1 ? -1 : 1 } }
        : { sort: { key, dir: key === "name" ? 1 : -1 } },
    ),

  clearFilters: () =>
    set({ query: "", status: "all", type: "all", provides: "all" }),

  /** Jump-start shortcuts from the empty detail pane. */
  quick: (kind: "removable" | "most-needed" | "most-demanding") =>
    set({
      query: "",
      type: "all",
      provides: "all",
      status: kind === "removable" ? "removable" : "all",
      sort:
        kind === "removable"
          ? { key: "name", dir: 1 }
          : {
              key: kind === "most-needed" ? "needed_by" : "needs",
              dir: -1,
            },
    }),
};
