import { create } from "zustand";
import { totalsOf, type Totals } from "../analysis";
import { fetchGraph, refreshGraph } from "../api";
import type { Graph, Pkg } from "../types";

interface Counts {
  formulae: number;
  casks: number;
  removable: number;
}

interface GraphState {
  graph: Graph | null;
  byId: Map<string, Pkg>;
  totals: Map<string, Totals>;
  counts: Counts;
  status: "idle" | "loading" | "ready" | "error";
  refreshing: boolean;
  error: string;
  load: () => Promise<void>;
  refresh: () => Promise<void>;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

const normalize = (n: Pkg): Pkg =>
  n.kind === "orphan" && !n.removable ? { ...n, kind: "shared" } : n;

const derive = (raw: Graph) => {
  const graph: Graph = { ...raw, nodes: raw.nodes.map(normalize) };
  const byId = new Map(graph.nodes.map((n) => [n.id, n] as const));
  let formulae = 0;
  let removable = 0;
  for (const n of graph.nodes) {
    if (n.type === "formula") formulae++;
    if (n.removable) removable++;
  }
  return {
    graph,
    byId,
    totals: totalsOf(byId),
    counts: { formulae, casks: graph.nodes.length - formulae, removable },
  };
};

export const useGraphStore = create<GraphState>()((set, get) => ({
  graph: null,
  byId: new Map(),
  totals: new Map(),
  counts: { formulae: 0, casks: 0, removable: 0 },
  status: "idle",
  refreshing: false,
  error: "",

  async load() {
    const { status } = get();
    if (status === "loading" || status === "ready") return;
    set({ status: "loading", error: "" });
    try {
      set({ ...derive(await fetchGraph()), status: "ready" });
    } catch (e) {
      set({ status: "error", error: message(e) });
    }
  },

  async refresh() {
    if (get().refreshing) return;
    set({ refreshing: true, error: "" });
    try {
      set({ ...derive(await refreshGraph()), status: "ready" });
    } catch (e) {
      set({ error: message(e) });
    } finally {
      set({ refreshing: false });
    }
  },
}));
