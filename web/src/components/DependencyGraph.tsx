import { useMemo } from "react";
import { Link } from "react-router";
import {
  Controls,
  Handle,
  MarkerType,
  Panel,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import { NODE_H, NODE_W, focusSubgraph, positions } from "../focus";
import { pkgPath } from "../lib/routes";
import { useGraphStore } from "../store/graph";
import { useThemeStore } from "../store/theme";
import { useViewStore } from "../store/view";
import type { Pkg } from "../types";
import { PkgShape } from "./PkgShape";

type PkgNode = Node<{ pkg: Pkg; focus: boolean }, "pkg">;

const cssVar = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const SIZE = { width: NODE_W, height: NODE_H };
const PILL =
  "flex items-center gap-2 rounded-md border px-2.5 font-mono text-xs";
const HANDLE = "pointer-events-none! opacity-0!";

function PkgNodeView({ data }: NodeProps<PkgNode>) {
  const { pkg, focus } = data;
  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        isConnectable={false}
        className={HANDLE}
      />
      {focus ? (
        <div
          style={SIZE}
          className={`${PILL} border-ink bg-ink font-semibold text-bg`}
          title={pkg.name}
        >
          <PkgShape pkg={pkg} />
          <span className="truncate">{pkg.name}</span>
        </div>
      ) : (
        <Link
          to={pkgPath(pkg.id)}
          title={pkg.desc ? `${pkg.name}\n${pkg.desc}` : pkg.name}
          style={SIZE}
          className={`pointer-events-auto cursor-pointer ${PILL} bg-surface text-ink hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
            pkg.removable ? "border-2 border-orphan" : "border-line"
          }`}
        >
          <PkgShape pkg={pkg} />
          <span className="truncate">{pkg.name}</span>
        </Link>
      )}
      <Handle
        type="source"
        position={Position.Right}
        isConnectable={false}
        className={HANDLE}
      />
    </>
  );
}

const nodeTypes: NodeTypes = { pkg: PkgNodeView };

export default function DependencyGraph({ pkg }: { pkg: Pkg }) {
  const byId = useGraphStore((s) => s.byId);
  const chain = useViewStore((s) => s.chain);
  const theme = useThemeStore((s) => s.theme);

  const { nodes, edges } = useMemo(() => {
    const sub = focusSubgraph(byId, pkg.id, chain);
    if (!sub) return { nodes: [] as PkgNode[], edges: [] as Edge[] };
    const pos = positions(sub);
    const color = { up: cssVar("--needed"), down: cssVar("--needs") };

    return {
      nodes: sub.nodes.map(
        (p): PkgNode => ({
          id: p.id,
          type: "pkg",
          position: pos.get(p.id)!,
          data: { pkg: p, focus: p.id === pkg.id },
          sourcePosition: Position.Right,
          targetPosition: Position.Left,
        }),
      ),
      edges: sub.edges.map(
        (e): Edge => ({
          id: e.id,
          source: e.source,
          target: e.target,
          style: { stroke: color[e.kind], strokeWidth: 1.5, opacity: 0.75 },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: color[e.kind],
            width: 14,
            height: 14,
          },
        }),
      ),
    };
    // `theme` isn't read below, but the colours come from CSS variables that change with it.
  }, [byId, pkg.id, chain, theme]);

  return (
    <div className="absolute inset-0">
      <ReactFlow
        key={`${pkg.id}:${chain}`} // fresh fit-to-screen for every package
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 24, minZoom: 0.7, maxZoom: 1 }}
        minZoom={0.1}
        maxZoom={2}
        nodesDraggable={false}
        nodesConnectable={false}
        nodesFocusable={false}
        edgesFocusable={false}
        elementsSelectable={false}
        zoomOnDoubleClick={false}
        panOnScroll
      >
        <Controls showInteractive={false} />
        <Panel
          position="top-left"
          className="rounded bg-surface/80 px-2 py-1 text-xs text-muted"
        >
          {chain
            ? "Each package sits as close to the selected one as the graph allows. Scroll to pan, pinch to zoom."
            : "Click any package to center the graph on it. Scroll to pan, pinch to zoom."}
        </Panel>
      </ReactFlow>
    </div>
  );
}
