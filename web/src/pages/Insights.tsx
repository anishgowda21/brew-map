import { useMemo } from "react";
import FootprintSection from "../components/FootprintSection";
import HubsSection from "../components/HubsSection";
import TreeSection from "../components/TreeSection";
import { summarize } from "../insights";
import { useGraphStore } from "../store/graph";

function Stat({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-md border border-line bg-surface p-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tabular-nums">{value}</dd>
      {hint && <dd className="mt-0.5 text-xs text-muted">{hint}</dd>}
    </div>
  );
}

export default function InsightsPage() {
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const s = useMemo(() => summarize(nodes ?? []), [nodes]);
  return (
    <div className="mx-auto max-w-4xl space-y-10 p-6">
      <section aria-label="Summary">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Formulae" value={s.formulae} />
          <Stat label="Casks" value={s.casks} />
          <Stat label="Installed by you" value={s.requested} hint="casks and requested formulae" />
          <Stat label="Pulled in" value={s.pulledIn} hint="formulae added as dependencies" />
          <Stat label="Removable" value={s.removable} hint="brew autoremove would take" />
          <Stat label="Commands" value={s.commands} />
        </dl>
      </section>
      <FootprintSection />
      <HubsSection />
      <TreeSection />
    </div>
  );
}
