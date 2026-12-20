import dagre from "@dagrejs/dagre";
import { reach, type PkgMap } from "./analysis";
import type { Pkg } from "./types";

// Keep in sync with the w-[190px] h-[30px] classes in DependencyGraph.tsx.
export const NODE_W = 190;
export const NODE_H = 30;

export interface FocusEdge {
  id: string;
  source: string; // the dependent
  target: string; // what it needs
  kind: "up" | "down";
}
export interface FocusGraph {
  nodes: Pkg[];
  edges: FocusEdge[];
}

/** Dependents on one side, dependencies on the other, each at its shortest distance. */
export function focusSubgraph(
  byId: PkgMap,
  id: string,
  deep: boolean,
): FocusGraph | null {
  const focus = byId.get(id);
  if (!focus) return null;

  const maxDepth = deep ? Infinity : 1;
  const up = reach(byId, id, "needed_by", maxDepth);
  const down = reach(byId, id, "needs", maxDepth);
  for (const k of down.keys()) up.delete(k); // a cycle: show it once, on the dependency side

  const nodes = [
    focus,
    ...[...up.keys(), ...down.keys()].flatMap((k) => byId.get(k) ?? []),
  ];

  // Edges only join neighbouring distances, which keeps the chain readable.
  const edges: FocusEdge[] = [];
  for (const [pid, d] of up) {
    for (const t of byId.get(pid)?.needs ?? []) {
      if (t === id ? d === 1 : up.get(t) === d - 1)
        edges.push({
          id: `${pid}>${t}`,
          source: pid,
          target: t,
          kind: "up",
        });
    }
  }
  const sources: [string, number][] = [[id, 0], ...down];
  for (const [pid, d] of sources) {
    for (const t of byId.get(pid)?.needs ?? []) {
      if (down.get(t) === d + 1)
        edges.push({
          id: `${pid}>${t}`,
          source: pid,
          target: t,
          kind: "down",
        });
    }
  }
  return { nodes, edges };
}

/** Left-to-right layered layout. Returns each node's top-left corner. */
export function positions(
  graph: FocusGraph,
): Map<string, { x: number; y: number }> {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: "LR", nodesep: 10, ranksep: 80 });
  for (const p of graph.nodes)
    g.setNode(p.id, { width: NODE_W, height: NODE_H });
  for (const e of graph.edges) g.setEdge(e.source, e.target);
  dagre.layout(g);

  const out = new Map<string, { x: number; y: number }>();
  for (const p of graph.nodes) {
    const n = g.node(p.id); // dagre reports the centre
    out.set(p.id, { x: n.x - NODE_W / 2, y: n.y - NODE_H / 2 });
  }
  return out;
}
