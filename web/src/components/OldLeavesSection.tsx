import { useMemo, useState } from "react";
import { Link } from "react-router";
import { oldestLeaves } from "../cleanup";
import { ago } from "../lib/format";
import { cleanupPath, pkgPath } from "../lib/routes";
import { useGraphStore } from "../store/graph";
import { PkgShape } from "./PkgShape";

const FIRST = 15;

export default function OldLeavesSection() {
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const [all, setAll] = useState(false);
  const leaves = useMemo(() => oldestLeaves(nodes ?? []), [nodes]);
  const shown = all ? leaves : leaves.slice(0, FIRST);

  return (
    <section aria-labelledby="old-h">
      <h2 id="old-h" className="text-lg font-semibold">
        Oldest things you installed{" "}
        <span className="font-normal tabular-nums text-muted">
          {leaves.length}
        </span>
      </h2>
      <p className="mt-1 text-sm text-muted">
        Packages you installed yourself that nothing else needs, oldest first.
        Homebrew doesn't record when you last used something, so age alone
        doesn't mean it's unused.
      </p>
      {leaves.length === 0 ? (
        <p className="mt-4 text-sm text-muted">No packages to show.</p>
      ) : (
        <>
          <ul className="mt-4 divide-y divide-line rounded-md border border-line bg-surface">
            {shown.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2">
                <PkgShape pkg={p} />
                <Link
                  to={pkgPath(p.id)}
                  className="min-w-0 flex-1 truncate font-mono text-sm hover:underline"
                >
                  {p.name}
                </Link>
                <span className="shrink-0 text-xs text-muted">
                  {p.installed_at
                    ? `Installed ${ago(new Date(p.installed_at * 1000).toISOString())}`
                    : "Date unknown"}
                </span>
                <Link
                  to={cleanupPath(p.id)}
                  className="shrink-0 text-xs font-medium text-formula underline underline-offset-2"
                >
                  What if I remove it?
                </Link>
              </li>
            ))}
          </ul>
          {leaves.length > FIRST && (
            <button
              type="button"
              onClick={() => setAll((v) => !v)}
              className="mt-3 text-sm font-medium underline underline-offset-2"
            >
              {all ? `Show only the oldest ${FIRST}` : `Show all ${leaves.length}`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
