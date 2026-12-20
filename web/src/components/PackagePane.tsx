import { useMemo } from "react";
import { useNavigate } from "react-router";
import { demanding, hubs } from "../insights";
import { plural } from "../lib/format";
import { pkgPath } from "../lib/routes";
import { filterPackages } from "../search";
import { useGraphStore } from "../store/graph";
import { uiActions, useUiStore } from "../store/ui";
import PackageDetail from "./PackageDetail";

const card =
  "rounded-md border border-line bg-surface p-4 text-left hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-60 disabled:hover:border-line";

export default function PackagePane({ id }: { id: string }) {
  const navigate = useNavigate();
  const pkg = useGraphStore((s) => s.byId.get(id));
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const totals = useGraphStore((s) => s.totals);
  const removable = useGraphStore((s) => s.counts.removable);

  const topNeeded = useMemo(
    () => hubs(nodes ?? [], totals, 1)[0],
    [nodes, totals],
  );
  const topDemanding = useMemo(
    () => demanding(nodes ?? [], totals, 1)[0],
    [nodes, totals],
  );

  function reviewRemovable() {
    uiActions.showRemovable();
    const first = filterPackages(nodes ?? [], useUiStore.getState()).items[0];
    if (first) navigate(pkgPath(first.id));
  }

  function open(pkgId: string) {
    uiActions.clearFilters();
    navigate(pkgPath(pkgId));
  }

  if (pkg) return <PackageDetail pkg={pkg} />;

  return (
    <section aria-label="Selected package" className="min-w-0 flex-1 overflow-auto">
      <div className="mx-auto w-full max-w-3xl p-8">
        {id && (
          <p role="alert" className="mb-5 border-l-4 border-orphan bg-surface px-3 py-2 text-sm">
            No installed package matches <span className="font-mono">{id}</span>. It may have been removed since
            the data was saved. Press Refresh to read Homebrew again.
          </p>
        )}
        <h2 className="text-lg font-semibold">Pick a package</h2>
        <p className="mt-2 text-sm text-muted">
          Choose one from the list to see what it needs and what needs it, or start from one of these.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          <button type="button" disabled={removable === 0} onClick={reviewRemovable} className={card}>
            <span className="block text-sm font-semibold">
              {removable ? `Review ${plural(removable, "removable package")}` : "Nothing removable"}
            </span>
            <span className="mt-1 block text-xs text-muted">
              {removable ? "What brew autoremove would take." : "Nothing installed is left over."}
            </span>
          </button>

          <button type="button" disabled={!topNeeded} onClick={() => topNeeded && open(topNeeded.id)} className={card}>
            <span className="block text-sm font-semibold">Most needed package</span>
            <span className="mt-1 block text-xs text-muted">The one the most others rest on.</span>
            {topNeeded && <span className="mt-2 block font-mono text-xs">{topNeeded.name}</span>}
          </button>

          <button type="button" disabled={!topDemanding} onClick={() => topDemanding && open(topDemanding.id)} className={card}>
            <span className="block text-sm font-semibold">Most demanding package</span>
            <span className="mt-1 block text-xs text-muted">The one that rests on the most others.</span>
            {topDemanding && <span className="mt-2 block font-mono text-xs">{topDemanding.name}</span>}
          </button>
        </div>
      </div>
    </section>
  );
}
