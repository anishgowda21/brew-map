import { Link } from "react-router";
import { pkgPath } from "../lib/routes";
import { useGraphStore } from "../store/graph";
import type { Pkg } from "../types";
import { PkgShape } from "./PkgShape";

export function PkgChip({ pkg }: { pkg: Pkg }) {
  return (
    <Link
      to={pkgPath(pkg.id)}
      className="inline-flex items-center gap-1.5 rounded border border-line bg-surface px-2 py-0.5 font-mono text-xs hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
    >
      <PkgShape pkg={pkg} />
      {pkg.name}
    </Link>
  );
}

export function PkgChips({
  ids,
  cap = 60,
}: {
  ids: string[];
  cap?: number;
}) {
  const byId = useGraphStore((s) => s.byId);
  const shown = ids.slice(0, cap).flatMap((id) => byId.get(id) ?? []);
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {shown.map((p) => (
        <PkgChip key={p.id} pkg={p} />
      ))}
      {ids.length > cap && (
        <span className="self-center text-xs text-muted">
          +{ids.length - cap} more
        </span>
      )}
    </div>
  );
}
