import { useMemo } from "react";
import { Link } from "react-router";
import { hubs } from "../insights";
import { pkgPath } from "../lib/routes";
import { useGraphStore } from "../store/graph";
import { PkgShape } from "./PkgShape";

export default function HubsSection() {
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const top = useMemo(() => hubs(nodes ?? [], 10), [nodes]);
  const max = top[0]?.needed_by.length ?? 1;

  return (
    <section aria-labelledby="hubs-h">
      <h2 id="hubs-h" className="text-lg font-semibold">Most depended on</h2>
      <p className="mt-1 text-sm text-muted">
        The packages the most other packages need.
      </p>
      {top.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No package depends on another.</p>
      ) : (
        <ol className="mt-4 divide-y divide-line rounded-md border border-line bg-surface">
          {top.map((p) => (
            <li key={p.id} className="grid grid-cols-[minmax(7rem,14rem)_1fr_2.5rem] items-center gap-3 px-3 py-1.5">
              <Link to={pkgPath(p.id)} className="flex min-w-0 items-center gap-2 hover:underline">
                <PkgShape pkg={p} />
                <span className="truncate font-mono text-sm">{p.name}</span>
              </Link>
              <div className="h-2 rounded bg-soft" aria-hidden>
                <div className="h-2 rounded bg-formula" style={{ width: `${(p.needed_by.length / max) * 100}%` }} />
              </div>
              <span className="text-right text-sm tabular-nums">{p.needed_by.length}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
