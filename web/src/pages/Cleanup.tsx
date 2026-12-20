import { useParams } from "react-router";
import CleanupHome from "../components/CleanupHome";
import CleanupList from "../components/CleanupList";
import ImpactView from "../components/ImpactView";
import { useGraphStore } from "../store/graph";

export default function CleanupPage() {
  const id = useParams()["*"] ?? "";
  const target = useGraphStore((s) => s.byId.get(id));

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <CleanupList selectedId={target?.id ?? ""} />
      <section
        aria-label="What removing it would do"
        className="min-h-0 min-w-0 flex-1 overflow-y-auto"
      >
        {target ? <ImpactView target={target} /> : <CleanupHome missingId={id} />}
      </section>
    </div>
  );
}
