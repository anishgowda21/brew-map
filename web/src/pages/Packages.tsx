import { Link, useParams } from "react-router";
import { pkgPath } from "../lib/routes";
import { useGraphStore } from "../store/graph";

export default function PackagesPage() {
  const id = useParams()["*"] ?? "";
  const pkg = useGraphStore((s) => s.byId.get(id));
  const graph = useGraphStore((s) => s.graph);
  const sample = graph?.nodes.slice(0, 6) ?? [];

  return (
    <div className="p-5 text-sm">
      {id === "" ? (
        <p className="text-muted">
          Nothing selected. The real list arrives in step 4.
        </p>
      ) : pkg ? (
        <p>
          Selected: <span className="font-mono font-semibold">{pkg.name}</span>{" "}
          needs {pkg.needs.length}, needed by {pkg.needed_by.length}.
        </p>
      ) : (
        <p className="text-orphan">
          No installed package matches <span className="font-mono">{id}</span>.
        </p>
      )}
      <ul className="mt-4 space-y-1">
        {sample.map((n) => (
          <li key={n.id}>
            <Link className="font-mono underline" to={pkgPath(n.id)}>
              {n.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
