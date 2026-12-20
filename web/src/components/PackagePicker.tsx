import { useMemo, useState } from "react";
import { filterPackages, type Filters } from "../search";
import { useGraphStore } from "../store/graph";
import { PkgShape } from "./PkgShape";

const BASE: Filters = {
  query: "",
  status: "all",
  type: "all",
  provides: "all",
  sort: { key: "name", dir: 1 },
};

export default function PackagePicker({
  id,
  label,
  onPick,
}: {
  id: string;
  label: string;
  onPick: (pkgId: string) => void;
}) {
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const [query, setQuery] = useState("");
  const matches = useMemo(
    () =>
      query.trim()
        ? filterPackages(nodes ?? [], { ...BASE, query }).items.slice(0, 8)
        : [],
    [nodes, query],
  );
  const pick = (pkgId: string) => {
    onPick(pkgId);
    setQuery("");
  };

  return (
    <div>
      <label htmlFor={id} className="sr-only">{label}</label>
      <input
        id={id}
        type="search"
        autoComplete="off"
        spellCheck={false}
        placeholder="Search for a package"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && matches[0]) pick(matches[0].id);
          if (e.key === "Escape") setQuery("");
        }}
        className="w-full max-w-md rounded-md border border-line bg-bg px-3 py-2 text-sm placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
      />
      {query.trim() &&
        (matches.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No package matches.</p>
        ) : (
          <ul className="mt-2 max-w-md divide-y divide-line rounded-md border border-line bg-surface">
            {matches.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => pick(p.id)}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink"
                >
                  <PkgShape pkg={p} />
                  <span className="shrink-0 font-mono text-sm">{p.name}</span>
                  <span className="truncate text-xs text-muted">{p.desc}</span>
                </button>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
