import { useNavigate } from "react-router";
import { pkgPath } from "../lib/routes";
import { plural } from "../lib/format";
import { filterPackages } from "../search";
import { useGraphStore } from "../store/graph";
import { uiActions, useUiStore } from "../store/ui";
import { PkgShape } from "./PkgShape";

export default function PackagePane({ id }: { id: string }) {
  const navigate = useNavigate();
  const pkg = useGraphStore((s) => s.byId.get(id));
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const removable = useGraphStore((s) => s.counts.removable);

  function quick(kind: "removable" | "most-needed") {
    uiActions.quick(kind);
    const first = filterPackages(nodes ?? [], useUiStore.getState()).items[0];
    if (first) navigate(pkgPath(first.id));
  }

  if (pkg) {
    return (
      <section
        aria-label="Selected package"
        className="min-w-0 flex-1 overflow-auto p-6 text-sm"
      >
        <h2 className="flex items-center gap-3 font-mono text-lg font-semibold">
          <PkgShape pkg={pkg} size="md" />
          {pkg.name}
        </h2>
        <p className="mt-2 text-muted">
          Needs {pkg.needs.length}, needed by {pkg.needed_by.length},{" "}
          {plural(pkg.executables.length, "command")}.
          {pkg.removable && " Removable."}
        </p>
        <p className="mt-4 text-muted">
          The full detail view arrives in step 5.
        </p>
      </section>
    );
  }

  return (
    <section
      aria-label="Selected package"
      className="min-w-0 flex-1 overflow-auto"
    >
      <div className="mx-auto w-full max-w-xl p-8">
        {id && (
          <p
            role="alert"
            className="mb-5 border-l-4 border-orphan bg-surface px-3 py-2 text-sm"
          >
            No installed package matches <span className="font-mono">{id}</span>
            . It may have been removed since the data was saved. Press Refresh
            to read Homebrew again.
          </p>
        )}
        <h2 className="text-lg font-semibold">Pick a package</h2>
        <p className="mt-2 text-sm text-muted">
          Choose one from the list to see what it needs and what needs it.
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={removable === 0}
            onClick={() => quick("removable")}
            className="rounded-md border border-line bg-surface p-4 text-left hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink disabled:opacity-60 disabled:hover:border-line"
          >
            <span className="block text-sm font-semibold">
              {removable
                ? `Review ${plural(removable, "removable package")}`
                : "Nothing removable"}
            </span>
            <span className="mt-1 block text-xs text-muted">
              {removable
                ? "What brew autoremove would take."
                : "Nothing installed is left over."}
            </span>
          </button>
          <button
            type="button"
            onClick={() => quick("most-needed")}
            className="rounded-md border border-line bg-surface p-4 text-left hover:border-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            <span className="block text-sm font-semibold">
              Most needed packages
            </span>
            <span className="mt-1 block text-xs text-muted">
              The ones lots of other packages rely on.
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
