import { create } from "zustand";
import { fetchGraph, refreshGraph } from "../api";
import type { Graph, Pkg } from "../types";

interface GraphState {
  graph: Graph | null;
  byId: Map<string, Pkg>;
  status: "idle" | "loading" | "ready" | "error";
  refreshing: boolean;
  error: string;
  load: () => Promise<void>;
  refresh: () => Promise<void>;
}

const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

const derive = (graph: Graph) => ({
  graph,
  byId: new Map(graph.nodes.map((n) => [n.id, n] as const)),
});

export const useGraphStore = create<GraphState>()((set, get) => ({
  graph: null,
  byId: new Map(),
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
