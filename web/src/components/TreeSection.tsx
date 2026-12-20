import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import type { Direction } from "../analysis";
import { hubs } from "../insights";
import { plural } from "../lib/format";
import { pkgPath } from "../lib/routes";
import { useGraphStore } from "../store/graph";
import { buildTree, type TreeNode } from "../tree";
import PackagePicker from "./PackagePicker";
import { PkgShape } from "./PkgShape";

function TreeItem({ node, depth, openDepth }: { node: TreeNode; depth: number; openDepth: number }) {
  const row = (
    <span className="flex min-w-0 items-center gap-2 py-0.5">
      <PkgShape pkg={node.pkg} />
      <Link to={pkgPath(node.pkg.id)} className="truncate font-mono text-sm hover:underline">{node.pkg.name}</Link>
      {node.repeated && <span className="shrink-0 text-xs text-muted">already shown above</span>}
    </span>
  );
  if (node.children.length === 0) return <li className="pl-5">{row}</li>;
  return (
    <li>
      <details open={depth < openDepth} className="group">
        <summary className="flex cursor-pointer list-none items-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink [&::-webkit-details-marker]:hidden">
          <span aria-hidden className="w-4 shrink-0 text-xs text-muted transition-transform group-open:rotate-90">▸</span>
          {row}
        </summary>
        <ul className="ml-2 border-l border-line pl-3">
          {node.children.map((c) => (
            <TreeItem key={c.pkg.id} node={c} depth={depth + 1} openDepth={openDepth} />
          ))}
        </ul>
      </details>
    </li>
  );
}

export default function TreeSection() {
  const [params, setParams] = useSearchParams();
  const byId = useGraphStore((s) => s.byId);
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const [dir, setDir] = useState<Direction>("needs");
  const [open, setOpen] = useState({ depth: 2, epoch: 0 });
  const target = byId.get(params.get("tree") ?? "");
  const targetId = target?.id;
  const tree = useMemo(() => (target ? buildTree(byId, target.id, dir) : null), [byId, target, dir]);
  const popular = useMemo(() => hubs(nodes ?? [], 5), [nodes]);

  useEffect(() => {
    if (targetId) document.getElementById("tree-h")?.scrollIntoView({ block: "start" });
  }, [targetId]);

  const pick = (id: string) => setParams({ tree: id }, { replace: true });
  const expand = (depth: number) => setOpen((o) => ({ depth, epoch: o.epoch + 1 }));
  const seg = (on: boolean) =>
    `px-3 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink ${on ? "bg-ink text-bg" : "bg-surface hover:bg-soft"}`;
  const small =
    "rounded border border-line px-2 py-1 text-xs font-medium hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink";

  return (
    <section aria-labelledby="tree-h">
      <h2 id="tree-h" className="text-lg font-semibold">Dependency tree</h2>
      <p className="mt-1 text-sm text-muted">
        Like <code className="font-mono">brew deps --tree</code>. Shared packages are expanded the first time and marked after that.
      </p>
      <div className="mt-3">
        <PackagePicker id="tree-search" label="Find a package to show its tree" onPick={pick} />
      </div>
      {!target || !tree ? (
        <p className="mt-4 text-sm text-muted">
          Pick a package above, or try{" "}
          {popular.map((p, i) => (
            <span key={p.id}>
              {i > 0 && ", "}
              <button type="button" onClick={() => pick(p.id)} className="font-mono underline underline-offset-2">
                {p.name}
              </button>
            </span>
          ))}
          .
        </p>
      ) : (
        <div className="mt-4 rounded-md border border-line bg-surface p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex divide-x divide-line overflow-hidden rounded-md border border-line">
              <button type="button" aria-pressed={dir === "needs"} className={seg(dir === "needs")} onClick={() => setDir("needs")}>Needs</button>
              <button type="button" aria-pressed={dir === "needed_by"} className={seg(dir === "needed_by")} onClick={() => setDir("needed_by")}>Needed by</button>
            </div>
            <button type="button" className={small} onClick={() => expand(Infinity)}>Expand all</button>
            <button type="button" className={small} onClick={() => expand(1)}>Collapse all</button>
            <p className="ml-auto text-xs text-muted">
              {dir === "needs" ? "Needs" : "Needed by"} {plural(tree.unique - 1, "package")} in total
            </p>
          </div>
          <ul key={`${target.id}:${dir}:${open.epoch}`} className="mt-3">
            <TreeItem node={tree.root} depth={0} openDepth={open.depth} />
          </ul>
        </div>
      )}
    </section>
  );
}
