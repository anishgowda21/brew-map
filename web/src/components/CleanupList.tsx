import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { oldestLeaves, removableRows } from "../cleanup";
import { ago, installedOn } from "../lib/format";
import { cleanupPath } from "../lib/routes";
import { filterPackages, type Filters } from "../search";
import { useGraphStore } from "../store/graph";
import type { Pkg } from "../types";
import { ChipGroup } from "./ChipGroup";
import { PkgShape } from "./PkgShape";

const BASE: Filters = { query: "", status: "all", type: "all", provides: "all", sort: { key: "name", dir: 1 } };
type Mode = "removable" | "oldest";
interface Item { pkg: Pkg; sub: string; trail?: string }

export default function CleanupList({ selectedId }: { selectedId: string }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const mode: Mode = params.get("list") === "oldest" ? "oldest" : "removable";
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const byId = useGraphStore((s) => s.byId);
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const removable = useMemo(() => removableRows(nodes ?? [], byId), [nodes, byId]);
  const oldest = useMemo(() => oldestLeaves(nodes ?? []), [nodes]);
  const q = query.trim();
  const items: Item[] = useMemo(() => {
    if (q) return filterPackages(nodes ?? [], { ...BASE, query: q }).items.slice(0, 100).map((pkg) => ({ pkg, sub: pkg.desc ?? "" }));
    if (mode === "oldest") return oldest.map((pkg) => ({
      pkg,
      sub: pkg.installed_at ? `Installed ${ago(new Date(pkg.installed_at * 1000).toISOString())}` : "Install date unknown",
    }));
    return removable.map(({ pkg, via }) => ({
      pkg,
      sub: via.length > 0 ? `Only needed by ${via.join(", ")}` : (pkg.desc ?? ""),
      trail: installedOn(pkg.installed_at),
    }));
  }, [q, mode, nodes, oldest, removable]);

  const linkTo = (id: string) => cleanupPath(id, mode === "oldest" ? "oldest" : undefined);

  useEffect(() => {
    if (selectedId) listRef.current?.querySelector(`[data-id="${CSS.escape(selectedId)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).matches("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section aria-label="Packages to clean up" className="flex min-h-0 flex-col border-b border-line bg-surface max-lg:h-72 lg:w-[22rem] lg:shrink-0 lg:border-b-0 lg:border-r">
      <div className="space-y-3 border-b border-line p-4">
        <label htmlFor="cleanup-search" className="sr-only">Search packages</label>
        <input ref={searchRef} id="cleanup-search" type="search" autoComplete="off" spellCheck={false}
          placeholder="Search any package (/)" value={query} onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && items[0]) navigate(linkTo(items[0].pkg.id));
            if (e.key === "ArrowDown") { e.preventDefault(); listRef.current?.querySelector("a")?.focus(); }
          }}
          className="w-full rounded-md border border-line bg-bg px-3 py-2 text-sm placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ink" />
        <ChipGroup<Mode> label="Show" value={mode}
          options={[
            { value: "removable", label: "Removable", count: removable.length, alert: removable.length > 0 },
            { value: "oldest", label: "Oldest", count: oldest.length },
          ]}
          onChange={(v) => setParams(v === "removable" ? {} : { list: v }, { replace: true })} />
      </div>
      <ul ref={listRef} className="min-h-0 flex-1 divide-y divide-line overflow-y-auto">
        {items.length === 0 ? (
          <li className="px-4 py-10 text-center text-sm text-muted">No package matches.</li>
        ) : items.map(({ pkg, sub, trail }) => {
          const sel = pkg.id === selectedId;
          return (
            <li key={pkg.id}>
              <Link to={linkTo(pkg.id)} data-id={pkg.id} aria-current={sel ? "page" : undefined}
                className={`flex items-center gap-3 border-l-4 px-4 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink ${sel ? "border-ink bg-soft" : "border-transparent hover:bg-soft"}`}>
                <PkgShape pkg={pkg} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-mono text-sm">{pkg.name}</span>
                  <span className="block truncate text-xs text-muted">{sub}</span>
                </span>
                {trail && <span className="shrink-0 text-xs text-muted">{trail}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-line px-4 py-2 text-xs text-muted">
        {q ? `${items.length} results` : `${items.length} ${mode === "oldest" ? "packages you installed" : "removable"}`}
      </p>
    </section>
  );
}
