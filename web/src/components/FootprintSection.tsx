import { useMemo, useState } from "react";
import { Link } from "react-router";
import { footprints } from "../insights";
import { pkgPath, treePath } from "../lib/routes";
import { useGraphStore } from "../store/graph";
import { PkgShape } from "./PkgShape";

const FIRST = 15;

export default function FootprintSection() {
  const byId = useGraphStore((s) => s.byId);
  const rows = useMemo(() => footprints(byId), [byId]);
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, FIRST);

  return (
    <section aria-labelledby="foot-h">
      <h2 id="foot-h" className="text-lg font-semibold">
        Biggest footprints{" "}
        <span className="font-normal tabular-nums text-muted">{rows.length}</span>
      </h2>
      <p className="mt-1 text-sm text-muted">
        The packages you installed on purpose, ranked by how much of your machine
        exists only because of them.
      </p>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-muted">Nothing to rank.</p>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto rounded-md border border-line bg-surface">
            <table className="w-full min-w-[34rem] text-sm">
              <thead className="text-left text-xs text-muted">
                <tr className="border-b border-line">
                  <th scope="col" className="px-3 py-2 font-normal">Package</th>
                  <th scope="col" className="px-3 py-2 text-right font-normal">Only it keeps</th>
                  <th scope="col" className="px-3 py-2 text-right font-normal">Pulls in</th>
                  <th scope="col" className="px-3 py-2 text-right font-normal">Needed by</th>
                  <th scope="col" className="px-3 py-2"><span className="sr-only">Tree</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.map((r) => (
                  <tr key={r.pkg.id}>
                    <td className="px-3 py-2">
                      <Link to={pkgPath(r.pkg.id)} className="inline-flex items-center gap-2 hover:underline">
                        <PkgShape pkg={r.pkg} />
                        <span className="font-mono text-sm">{r.pkg.name}</span>
                      </Link>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums font-medium">{r.exclusive}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.pulls}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{r.dependents}</td>
                    <td className="px-3 py-2 text-right">
                      <Link to={treePath(r.pkg.id)} className="text-xs font-medium text-formula underline underline-offset-2">
                        Tree
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {rows.length > FIRST && (
            <button type="button" onClick={() => setAll((v) => !v)} className="mt-3 text-sm font-medium underline underline-offset-2">
              {all ? `Show only the top ${FIRST}` : `Show all ${rows.length}`}
            </button>
          )}
        </>
      )}
    </section>
  );
}
