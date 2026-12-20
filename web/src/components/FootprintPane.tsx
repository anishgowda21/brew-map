import { useMemo } from "react";
import { Link } from "react-router";
import { footprints } from "../insights";
import { pkgPath, treePath } from "../lib/routes";
import { useGraphStore } from "../store/graph";
import Pane from "./Pane";
import { PkgShape } from "./PkgShape";

export default function FootprintPane() {
  const byId = useGraphStore((s) => s.byId);
  const rows = useMemo(() => footprints(byId), [byId]);
  return (
    <Pane>
      <h2 className="text-lg font-semibold">Biggest footprints <span className="font-normal tabular-nums text-muted">{rows.length}</span></h2>
      <p className="mt-1 text-sm text-muted">The packages you installed on purpose, ranked by how much of your machine exists only because of them.</p>
      {rows.length === 0 ? <p className="mt-4 text-sm text-muted">Nothing to rank.</p> : (
        <table className="mt-4 w-full rounded-md border border-line bg-surface text-sm">
          <thead className="sticky top-0 bg-surface text-left text-xs text-muted shadow-[0_1px_0_0_var(--line)]">
            <tr><th className="px-3 py-2 font-normal">Package</th><th className="px-3 py-2 text-right font-normal">Only it keeps</th><th className="px-3 py-2 text-right font-normal">Pulls in</th><th className="px-3 py-2 text-right font-normal">Needed by</th><th className="px-3 py-2"><span className="sr-only">Tree</span></th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.pkg.id}>
                <td className="px-3 py-2"><Link to={pkgPath(r.pkg.id)} className="inline-flex items-center gap-2 hover:underline"><PkgShape pkg={r.pkg} /><span className="font-mono text-sm">{r.pkg.name}</span></Link></td>
                <td className="px-3 py-2 text-right font-medium tabular-nums">{r.exclusive}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.pulls}</td>
                <td className="px-3 py-2 text-right tabular-nums">{r.dependents}</td>
                <td className="px-3 py-2 text-right"><Link to={treePath(r.pkg.id)} className="text-xs font-medium text-formula underline underline-offset-2">Tree</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Pane>
  );
}
