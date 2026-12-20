import { useMemo } from "react";
import { Link } from "react-router";
import { removalImpact } from "../analysis";
import { uninstallCommand, usesCommand } from "../cleanup";
import { plural } from "../lib/format";
import { cleanupPath, pkgPath } from "../lib/routes";
import { describeStatus } from "../status";
import { useGraphStore } from "../store/graph";
import type { Pkg } from "../types";
import CommandBox from "./CommandBox";
import { PkgChips } from "./PkgChip";
import { PkgShape } from "./PkgShape";

export default function ImpactView({ target }: { target: Pkg }) {
  const byId = useGraphStore((s) => s.byId);
  const impact = useMemo(
    () => removalImpact(byId, target.id),
    [byId, target.id],
  );
  const status = describeStatus(target, byId);
  const uses = usesCommand(target);
  const blocked = impact.breaks.length + impact.recorded.length;

  return (
    <div className="mx-auto max-w-3xl p-6">
      <div className="flex items-center gap-3">
        <PkgShape pkg={target} size="md" />
        <h2 className="min-w-0 truncate font-mono text-lg font-semibold">
          {target.name}
        </h2>
        <Link
          to={pkgPath(target.id)}
          className="ml-auto shrink-0 text-sm font-medium text-formula underline underline-offset-2"
        >
          Open package
        </Link>
      </div>
      {target.desc && <p className="mt-1 text-sm text-muted">{target.desc}</p>}
      <div className={`mt-4 border-l-4 bg-soft px-3 py-2 text-sm ${target.removable ? "border-orphan" : "border-line"}`}>
        <p>{status.text}</p>
        {status.because && <p className="mt-1 font-mono text-xs">{status.because.join(", ")}</p>}
      </div>
      {impact.breaks.length > 0 ? (
        <>
          <h3 className="mt-6 text-sm font-semibold">
            {plural(impact.breaks.length, "installed package")} would break
          </h3>
          <p className="mt-1 text-sm text-muted">
            These depend on it, directly or through other packages.
          </p>
          <PkgChips ids={impact.breaks} href={cleanupPath} />
        </>
      ) : null}

      {impact.recorded.length > 0 && (
        <>
          <h3 className="mt-6 text-sm font-semibold">
            {plural(impact.recorded.length, "package")} still list it in their install records
          </h3>
          <p className="mt-1 text-sm text-muted">
            None of them declares it as a dependency, but Homebrew checks install records when you uninstall
            something, so it would most likely refuse until those packages are reinstalled or removed.
          </p>
          <PkgChips ids={impact.recorded} href={cleanupPath} />
        </>
      )}

      {blocked === 0 && (
        <>
          <h3 className="mt-6 text-sm font-semibold">Nothing installed needs it</h3>
          <p className="mt-1 text-sm text-muted">Removing it breaks nothing.</p>
        </>
      )}

      <h3 className="mt-6 text-sm font-semibold">
        {impact.freed.length > 0
          ? `${plural(impact.freed.length, "more package")} could then be removed`
          : "Nothing else would become removable"}
      </h3>
      {impact.freed.length > 0 ? (
        <>
          <p className="mt-1 text-sm text-muted">
            {blocked > 0
              ? "If you also removed everything listed above, brew autoremove could take these too:"
              : "Afterwards, brew autoremove could take these too:"}
          </p>
          <PkgChips ids={impact.freed} href={cleanupPath} />
        </>
      ) : (
        <p className="mt-1 text-sm text-muted">
          {target.needs.length > 0
            ? "Everything it needs is also needed by something else you keep."
            : "It needs no other packages."}
        </p>
      )}
      <div className="mt-6 space-y-2">
        {uses && <CommandBox label="See who needs it" command={uses} />}
        <CommandBox label="Remove it" command={uninstallCommand(target)} />
      </div>
    </div>
  );
}
