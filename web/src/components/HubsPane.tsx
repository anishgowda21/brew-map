import { useMemo } from "react";
import { Link } from "react-router";
import { demanding, hubs } from "../insights";
import { pkgPath } from "../lib/routes";
import { useGraphStore } from "../store/graph";
import type { Pkg } from "../types";
import Pane from "./Pane";
import { PkgShape } from "./PkgShape";

function RankList({
  id,
  title,
  blurb,
  empty,
  items,
  count,
}: {
  id: string;
  title: string;
  blurb: string;
  empty: string;
  items: Pkg[];
  count: (p: Pkg) => number;
}) {
  const max = items[0] ? count(items[0]) : 1;
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-lg font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-muted">{blurb}</p>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-muted">{empty}</p>
      ) : (
        <ol className="mt-4 divide-y divide-line rounded-md border border-line bg-surface">
          {items.map((p) => (
            <li key={p.id} className="grid grid-cols-[minmax(7rem,14rem)_1fr_2.5rem] items-center gap-3 px-3 py-1.5">
              <Link to={pkgPath(p.id)} className="flex min-w-0 items-center gap-2 hover:underline">
                <PkgShape pkg={p} />
                <span className="truncate font-mono text-sm">{p.name}</span>
              </Link>
              <div className="h-2 rounded bg-soft" aria-hidden>
                <div className="h-2 rounded bg-formula" style={{ width: `${(count(p) / max) * 100}%` }} />
              </div>
              <span className="text-right text-sm tabular-nums">{count(p)}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export default function HubsPane() {
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const needed = useMemo(() => hubs(nodes ?? [], 15), [nodes]);
  const demanders = useMemo(() => demanding(nodes ?? [], 15), [nodes]);

  return (
    <Pane>
      <div className="space-y-10">
        <RankList
          id="hubs-h"
          title="Most depended on"
          blurb="The packages the most other packages need. Removing any of these would ripple the furthest."
          empty="No package depends on another."
          items={needed}
          count={(p) => p.needed_by.length}
        />
        <RankList
          id="demanding-h"
          title="Most demanding"
          blurb="The packages that need the most others. These pull the most onto your machine."
          empty="No package needs another."
          items={demanders}
          count={(p) => p.needs.length}
        />
      </div>
    </Pane>
  );
}
