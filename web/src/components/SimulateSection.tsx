import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { removalImpact } from "../analysis";
import { uninstallCommand, usesCommand } from "../cleanup";
import { plural } from "../lib/format";
import { pkgPath } from "../lib/routes";
import { filterPackages, type Filters } from "../search";
import { useGraphStore } from "../store/graph";
import CommandBox from "./CommandBox";
import { PkgChips } from "./PkgChip";
import { PkgShape } from "./PkgShape";

const BASE: Filters = {
  query: "",
  status: "all",
  type: "all",
  provides: "all",
  sort: { key: "name", dir: 1 },
};

export default function SimulateSection() {
  const [params, setParams] = useSearchParams();
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const byId = useGraphStore((s) => s.byId);
  const [query, setQuery] = useState("");

  const target = byId.get(params.get("remove") ?? "");
  const targetId = target?.id;
  const impact = useMemo(
    () => (target ? removalImpact(byId, target.id) : null),
    [byId, target],
  );
  const matches = useMemo(
    () =>
      query.trim()
        ? filterPackages(nodes ?? [], { ...BASE, query }).items.slice(0, 8)
        : [],
    [nodes, query],
  );

  useEffect(() => {
    if (targetId)
      document
        .getElementById("simulate-h")
        ?.scrollIntoView({ block: "start" });
  }, [targetId]);

  const pick = (id: string) => {
    setParams({ remove: id }, { replace: true });
    setQuery("");
  };
  const clear = () => setParams({}, { replace: true });
  const uses = target ? usesCommand(target) : null;

  return (
    <section aria-labelledby="simulate-h">
      <h2 id="simulate-h" className="text-lg font-semibold">
        What if I remove…
      </h2>
      <p className="mt-1 text-sm text-muted">
        Pick any package to see what would break and what would become removable
        afterwards.
      </p>

      <label htmlFor="sim-search" className="sr-only">
        Find a package to simulate removing
      </label>
      <input
        id="sim-search"
        type="search"
        autoComplete="off"
        spellCheck={false}
        placeholder="Search for a package"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && matches[0]) pick(matches[0].id);
          if (e.key === "Escape") setQuery("");
        }}
        className="mt-3 w-full max-w-md rounded-md border border-line bg-bg px-3 py-2 text-sm placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
      />

      {query.trim() &&
        (matches.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No package matches.</p>
        ) : (
          <ul className="mt-2 max-w-md divide-y divide-line rounded-md border border-line bg-surface">
            {matches.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => pick(p.id)}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink"
                >
                  <PkgShape pkg={p} />
                  <span className="shrink-0 font-mono text-sm">{p.name}</span>
                  <span className="truncate text-xs text-muted">{p.desc}</span>
                </button>
              </li>
            ))}
          </ul>
        ))}

      {target && impact && (
        <div className="mt-5 rounded-md border border-line bg-surface p-4">
          <div className="flex items-center gap-3">
            <PkgShape pkg={target} size="md" />
            <Link
              to={pkgPath(target.id)}
              className="min-w-0 truncate font-mono text-base font-semibold hover:underline"
            >
              {target.name}
            </Link>
            <button
              type="button"
              onClick={clear}
              className="ml-auto rounded border border-line px-2 py-0.5 text-xs font-medium hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              Clear
            </button>
          </div>

          <div className="mt-4 space-y-5 text-sm">
            {target.removable && (
              <p className="border-l-4 border-orphan bg-soft px-3 py-2">
                Already removable:{" "}
                <code className="font-mono">brew autoremove</code> would take it.
              </p>
            )}
            <div>
              <h3 className="font-semibold">
                {impact.breaks.length > 0
                  ? `${plural(impact.breaks.length, "installed package")} would break`
                  : "Nothing installed needs it"}
              </h3>
              {impact.breaks.length > 0 ? (
                <>
                  <p className="mt-1 text-muted">
                    These depend on it, directly or through other packages.
                  </p>
                  <PkgChips ids={impact.breaks} />
                </>
              ) : (
                <p className="mt-1 text-muted">Removing it breaks nothing.</p>
              )}
            </div>
            <div>
              <h3 className="font-semibold">
                {impact.freed.length > 0
                  ? `${plural(impact.freed.length, "more package")} could then be removed`
                  : "Nothing else would become removable"}
              </h3>
              {impact.freed.length > 0 ? (
                <PkgChips ids={impact.freed} />
              ) : (
                <p className="mt-1 text-muted">
                  Everything it needs is also needed by something else you keep.
                </p>
              )}
            </div>
            <div className="space-y-2">
              {uses && (
                <CommandBox label="See who needs it" command={uses} />
              )}
              <CommandBox
                label="Remove it"
                command={uninstallCommand(target)}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
