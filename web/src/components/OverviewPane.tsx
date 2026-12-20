import { useMemo } from "react";
import { Link } from "react-router";
import { summarize } from "../insights";
import { useGraphStore } from "../store/graph";
import Pane from "./Pane";

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-md border border-line bg-surface p-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="mt-0.5 text-xs text-muted">{hint}</dd>}
    </div>
  );
}
const link = "font-medium text-formula underline underline-offset-2";

export default function OverviewPane() {
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const s = useMemo(() => summarize(nodes ?? []), [nodes]);
  return (
    <Pane>
      <h2 className="text-lg font-semibold">Overview</h2>
      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Formulae" value={s.formulae} />
        <Stat label="Casks" value={s.casks} />
        <Stat label="Installed by you" value={s.requested} hint="casks and requested formulae" />
        <Stat label="Pulled in" value={s.pulledIn} hint="formulae added as dependencies" />
        <Stat label="Removable" value={s.removable} hint="brew autoremove would take" />
        <Stat label="Commands" value={s.commands} />
      </dl>
      <ul className="mt-8 space-y-3 text-sm">
        <li><Link to="/insights/footprints" className={link}>Biggest footprints</Link><span className="text-muted">: packages you installed that pull in the most.</span></li>
        <li><Link to="/insights/hubs" className={link}>Most depended on</Link><span className="text-muted">: packages the most others rely on.</span></li>
        <li><Link to="/insights/tree" className={link}>Dependency tree</Link><span className="text-muted">: explore any package.</span></li>
        <li><Link to="/cleanup" className={link}>Cleanup</Link><span className="text-muted">: what you can remove.</span></li>
      </ul>
    </Pane>
  );
}
