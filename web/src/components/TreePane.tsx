import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import type { Direction } from "../analysis";
import { hubs } from "../insights";
import { plural } from "../lib/format";
import { buildTree, expandKeys, flattenTree } from "../tree";
import { useGraphStore } from "../store/graph";
import PackagePicker from "./PackagePicker";
import TreeList from "./TreeList";

const seg = (on: boolean) => `px-3 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink ${on ? "bg-ink text-bg" : "bg-surface hover:bg-soft"}`;
const small = "rounded border border-line px-2 py-1 text-xs font-medium hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink";

export default function TreePane() {
  const [params, setParams] = useSearchParams();
  const byId = useGraphStore((s) => s.byId);
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const [dir, setDir] = useState<Direction>("needs");
  const [custom, setCustom] = useState<{ key: string; set: Set<string> } | null>(null);
  const wanted = params.get("tree") ?? "";
  const target = byId.get(wanted);
  const tree = useMemo(() => (target ? buildTree(byId, target.id, dir) : null), [byId, target, dir]);
  const popular = useMemo(() => hubs(nodes ?? [], 5), [nodes]);
  const treeKey = `${target?.id ?? ""}:${dir}`;
  const defaults = useMemo(() => (tree ? expandKeys(tree.root, 2) : new Set<string>()), [tree]);
  const expanded = custom?.key === treeKey ? custom.set : defaults;
  const rows = useMemo(() => (tree ? flattenTree(tree.root, expanded) : []), [tree, expanded]);
  const setExpanded = (set: Set<string>) => setCustom({ key: treeKey, set });
  const toggle = (key: string) => {
    const next = new Set(expanded);
    if (!next.delete(key)) next.add(key);
    setExpanded(next);
  };
  const pick = (id: string) => setParams({ tree: id }, { replace: true });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="relative z-20 shrink-0 border-b border-line bg-surface px-6 py-4">
        <h2 className="text-lg font-semibold">Dependency tree</h2>
        <p className="mt-1 text-sm text-muted">Like <code className="font-mono">brew deps --tree</code>. A package appearing more than once is marked after the first.</p>
        <div className="mt-3"><PackagePicker id="tree-search" label="Find a package to show its tree" onPick={pick} /></div>
      </div>
      {!target || !tree ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-6 text-sm text-muted">
          {wanted && <p role="alert" className="mb-4 border-l-4 border-orphan bg-surface px-3 py-2 text-ink">No installed package matches <span className="font-mono">{wanted}</span>.</p>}
          Pick a package above, or try {popular.map((p, i) => <span key={p.id}>{i > 0 && ", "}<button type="button" onClick={() => pick(p.id)} className="font-mono text-ink underline underline-offset-2">{p.name}</button></span>)}.
        </div>
      ) : (
        <>
          <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line bg-surface px-6 py-2">
            <div className="inline-flex divide-x divide-line overflow-hidden rounded-md border border-line">
              <button type="button" aria-pressed={dir === "needs"} className={seg(dir === "needs")} onClick={() => setDir("needs")}>Needs</button>
              <button type="button" aria-pressed={dir === "needed_by"} className={seg(dir === "needed_by")} onClick={() => setDir("needed_by")}>Needed by</button>
            </div>
            <button type="button" className={small} onClick={() => setExpanded(expandKeys(tree.root, Infinity))}>Expand all</button>
            <button type="button" className={small} onClick={() => setExpanded(expandKeys(tree.root, 1))}>Collapse all</button>
            <p className="ml-auto text-xs text-muted">{dir === "needs" ? "Needs" : "Needed by"} {plural(tree.unique - 1, "package")} in total</p>
          </div>
          <div className="flex min-h-0 flex-1 flex-col bg-bg"><TreeList key={treeKey} rows={rows} expanded={expanded} onToggle={toggle} /></div>
        </>
      )}
    </div>
  );
}
