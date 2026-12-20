import { useMemo } from "react";
import { Link } from "react-router";
import { removableRows } from "../cleanup";
import { installedOn, plural } from "../lib/format";
import { pkgPath } from "../lib/routes";
import { useGraphStore } from "../store/graph";
import CommandBox from "./CommandBox";
import { PkgShape } from "./PkgShape";

export default function RemovableSection() {
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const byId = useGraphStore((s) => s.byId);
  const rows = useMemo(
    () => removableRows(nodes ?? [], byId),
    [nodes, byId],
  );

  return (
    <section aria-labelledby="removable-h">
      <h2 id="removable-h" className="text-lg font-semibold">
        Removable{" "}
        <span className="font-normal tabular-nums text-muted">
          {rows.length}
        </span>
      </h2>
      <p className="mt-1 text-sm text-muted">
        This is what <code className="font-mono">brew autoremove</code> would
        uninstall: packages that came in as dependencies and that nothing you
        installed still needs, including ones only kept alive by other removable
        packages.
      </p>

      {rows.length === 0 ? (
        <p className="mt-4 rounded-md border border-line bg-surface p-4 text-sm">
          Nothing is left over. Every dependency is still needed by something you
          installed.
        </p>
      ) : (
        <>
          <div className="mt-4 space-y-2">
            <CommandBox
              label="Preview first"
              command="brew autoremove --dry-run"
            />
            <CommandBox label="Then remove all" command="brew autoremove" />
          </div>
          <p className="mt-2 text-xs text-muted">
            Compare the dry run with the list below before you run the second
            command. This page never runs anything itself.
          </p>
          <ul className="mt-4 divide-y divide-line rounded-md border border-line bg-surface">
            {rows.map(({ pkg, via }) => (
              <li key={pkg.id} className="flex items-start gap-3 px-3 py-2">
                <span className="mt-1.5">
                  <PkgShape pkg={pkg} />
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    to={pkgPath(pkg.id)}
                    className="font-mono text-sm hover:underline"
                  >
                    {pkg.name}
                  </Link>
                  {via.length > 0 && (
                    <p className="mt-0.5 text-xs text-muted">
                      Only needed by{" "}
                      {plural(via.length, "other removable package")}:
                      {" "}
                      <span className="font-mono">{via.join(", ")}</span>
                    </p>
                  )}
                </div>
                <span className="shrink-0 text-xs text-muted">
                  {installedOn(pkg.installed_at)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
