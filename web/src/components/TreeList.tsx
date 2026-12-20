import { useRef } from "react";
import { Link } from "react-router";
import { useVirtualizer } from "@tanstack/react-virtual";
import { pkgPath } from "../lib/routes";
import type { TreeRow } from "../tree";
import { PkgShape } from "./PkgShape";

const ROW_H = 30;
const INDENT = 20;

export default function TreeList({ rows, expanded, onToggle }: { rows: TreeRow[]; expanded: ReadonlySet<string>; onToggle: (key: string) => void }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({ count: rows.length, getScrollElement: () => scrollRef.current, estimateSize: () => ROW_H, overscan: 12 });
  return (
    <div ref={scrollRef} className="min-h-0 flex-1 overflow-auto">
      <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((v) => {
          const { key, node, depth } = rows[v.index];
          const canToggle = node.children.length > 0;
          const open = expanded.has(key);
          return (
            <div key={key} className="absolute left-0 top-0 flex w-full items-center gap-1.5 pr-4 hover:bg-soft"
              style={{ height: ROW_H, transform: `translateY(${v.start}px)`, paddingLeft: 12 + depth * INDENT }}>
              {canToggle ? (
                <button type="button" aria-label={`${open ? "Collapse" : "Expand"} ${node.pkg.name}`} aria-expanded={open} onClick={() => onToggle(key)}
                  className="flex size-5 shrink-0 items-center justify-center rounded text-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink">
                  <span aria-hidden className={`text-xs transition-transform ${open ? "rotate-90" : ""}`}>▸</span>
                </button>
              ) : <span className="size-5 shrink-0" />}
              <PkgShape pkg={node.pkg} />
              <Link to={pkgPath(node.pkg.id)} className={`min-w-0 truncate font-mono text-sm hover:underline ${depth === 0 ? "font-semibold" : ""}`}>{node.pkg.name}</Link>
              {canToggle && <span className="shrink-0 text-xs tabular-nums text-muted">{node.children.length}</span>}
              {node.repeated && <span className="shrink-0 text-xs text-muted">already shown above</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
