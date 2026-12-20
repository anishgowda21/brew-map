import { memo, useEffect, useMemo, useRef } from "react";
import type { KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useShallow } from "zustand/react/shallow";
import { pkgPath } from "../lib/routes";
import {
  filterPackages,
  passes,
  type Filters,
  type Match,
  type ProvidesFilter,
  type SortKey,
  type StatusFilter,
  type TypeFilter,
} from "../search";
import { useGraphStore } from "../store/graph";
import { uiActions, useUiStore } from "../store/ui";
import { useViewStore, viewActions } from "../store/view";
import type { Pkg } from "../types";
import { ChipGroup, type ChipOption } from "./ChipGroup";
import { PkgShape } from "./PkgShape";

const STATUS: [StatusFilter, string][] = [
  ["all", "All"],
  ["removable", "Removable"],
  ["leaf", "Leaves"],
  ["shared", "Shared"],
];
const TYPES: [TypeFilter, string][] = [
  ["all", "Both"],
  ["formula", "Formulae"],
  ["cask", "Casks"],
];
const PROVIDES: [ProvidesFilter, string][] = [
  ["all", "Anything"],
  ["commands", "Commands"],
];

function Sub({ pkg, match }: { pkg: Pkg; match?: Match }) {
  if (match?.via === "command") {
    return (
      <>
        <span className="font-medium text-formula">Command</span>{" "}
        <span className="font-mono">{match.text}</span>
      </>
    );
  }
  const label = pkg.removable
    ? "Removable"
    : pkg.kind === "leaf"
      ? "Leaf"
      : "Shared";
  return (
    <>
      <span className={`font-medium ${pkg.removable ? "text-orphan" : ""}`}>
        {label}
      </span>
      {pkg.desc ? ` ${pkg.desc}` : ""}
    </>
  );
}

const Row = memo(function Row({
  pkg,
  match,
  selected,
}: {
  pkg: Pkg;
  match?: Match;
  selected: boolean;
}) {
  const num = (v: number) => <span className={v ? "" : "text-line"}>{v}</span>;
  return (
    <li>
      <Link
        to={pkgPath(
          pkg.id,
          match?.via === "command" ? "commands" : undefined,
        )}
        data-id={pkg.id}
        aria-current={selected ? "page" : undefined}
        className={`flex items-center gap-3 border-l-4 px-4 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink ${
          selected ? "border-ink bg-soft" : "border-transparent hover:bg-soft"
        }`}
      >
        <PkgShape pkg={pkg} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-mono text-sm">{pkg.name}</span>
          <span className="block truncate text-xs text-muted">
            <Sub pkg={pkg} match={match} />
          </span>
        </span>
        <span className="w-10 text-right text-sm tabular-nums">
          {num(pkg.needs.length)}
        </span>
        <span className="w-16 text-right text-sm tabular-nums">
          {num(pkg.needed_by.length)}
        </span>
      </Link>
    </li>
  );
});

function SortButton({
  k,
  label,
  sort,
  className,
}: {
  k: SortKey;
  label: string;
  sort: Filters["sort"];
  className: string;
}) {
  const active = sort.key === k;
  return (
    <button
      type="button"
      aria-label={`Sort by ${label}`}
      onClick={() => uiActions.toggleSort(k)}
      className={`${className} hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
        active ? "font-medium text-ink" : ""
      }`}
    >
      {label}
      {active && (
        <span aria-hidden className="ml-1">
          {sort.dir === 1 ? "↑" : "↓"}
        </span>
      )}
    </button>
  );
}

export default function PackageList({ selectedId }: { selectedId: string }) {
  const navigate = useNavigate();
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const listOpen = useViewStore((s) => s.listOpen);
  const filters = useUiStore(
    useShallow(
      (s): Filters => ({
        query: s.query,
        status: s.status,
        type: s.type,
        provides: s.provides,
        sort: s.sort,
      }),
    ),
  );

  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const { items, matches } = useMemo(
    () => filterPackages(nodes ?? [], filters),
    [nodes, filters],
  );

  const options = useMemo(() => {
    const all = nodes ?? [];
    const { status, type, provides } = filters;
    const count = (o: Partial<Pick<Filters, "status" | "type" | "provides">>) =>
      all.filter((p) => passes(p, { status, type, provides, ...o })).length;
    return {
      status: STATUS.map(
        ([value, label]): ChipOption<StatusFilter> => ({
          value,
          label,
          count: count({ status: value }),
          alert: value === "removable",
        }),
      ),
      type: TYPES.map(
        ([value, label]): ChipOption<TypeFilter> => ({
          value,
          label,
          count: count({ type: value }),
        }),
      ),
      provides: PROVIDES.map(
        ([value, label]): ChipOption<ProvidesFilter> => ({
          value,
          label,
          count: count({ provides: value }),
        }),
      ),
    };
  }, [nodes, filters.status, filters.type, filters.provides]); // eslint-disable-line react-hooks/exhaustive-deps

  // Keep the selected row visible when the selection changes.
  useEffect(() => {
    if (!selectedId) return;
    listRef.current
      ?.querySelector(`[data-id="${CSS.escape(selectedId)}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  // "/" jumps to search, "[" hides or shows the list.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        (e.target as HTMLElement).matches(
          "input, textarea, select, [contenteditable]",
        )
      )
        return;
      if (e.key === "[") {
        viewActions.toggleList();
      } else if (e.key === "/") {
        e.preventDefault();
        viewActions.setList(true);
        requestAnimationFrame(() => {
          searchRef.current?.focus();
          searchRef.current?.select();
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const rows = () =>
    Array.from(listRef.current?.querySelectorAll<HTMLAnchorElement>("a") ?? []);

  function onSearchKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      rows()[0]?.focus();
    } else if (e.key === "Enter" && items[0]) {
      navigate(
        pkgPath(
          items[0].id,
          matches.get(items[0].id)?.via === "command"
            ? "commands"
            : undefined,
        ),
      );
    }
  }

  function onListKeyDown(e: KeyboardEvent<HTMLUListElement>) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const links = rows();
    const i = links.indexOf(e.target as HTMLAnchorElement);
    if (e.key === "ArrowUp" && i <= 0) searchRef.current?.focus();
    else
      links[
        Math.max(
          0,
          Math.min(links.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)),
        )
      ]?.focus();
  }

  function onPaneKeyDown(e: KeyboardEvent<HTMLElement>) {
    if (e.key !== "Escape") return;
    if (filters.query) uiActions.setQuery("");
    else if (selectedId) navigate("/packages");
  }

  if (!listOpen) {
    return (
      <aside className="shrink-0 border-b border-line bg-surface max-lg:h-9 lg:w-9 lg:border-b-0 lg:border-r">
        <button
          type="button"
          aria-label="Show package list"
          aria-expanded={false}
          title="Show list ([)"
          onClick={viewActions.toggleList}
          className="flex size-9 items-center justify-center text-muted hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          »
        </button>
      </aside>
    );
  }

  return (
    <section
      aria-label="Package list"
      onKeyDown={onPaneKeyDown}
      className="flex min-h-0 flex-col border-b border-line bg-surface max-lg:h-80 lg:w-[22rem] lg:shrink-0 lg:border-b-0 lg:border-r"
    >
      <div className="space-y-3 border-b border-line p-4">
        <div className="flex items-center gap-2">
          <label htmlFor="pkg-search" className="sr-only">
            Search packages
          </label>
          <input
            ref={searchRef}
            id="pkg-search"
            type="search"
            autoComplete="off"
            spellCheck={false}
            placeholder="Search names, commands (/)"
            value={filters.query}
            onChange={(e) => uiActions.setQuery(e.target.value)}
            onKeyDown={onSearchKeyDown}
            className="min-w-0 flex-1 rounded-md border border-line bg-bg px-3 py-2 text-sm placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          />
          <button
            type="button"
            aria-label="Hide package list"
            title="Hide list ([)"
            onClick={viewActions.toggleList}
            className="flex size-9 shrink-0 items-center justify-center rounded-md border border-line text-muted hover:border-ink hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            «
          </button>
        </div>
        <ChipGroup
          label="Status"
          value={filters.status}
          options={options.status}
          onChange={uiActions.setStatus}
        />
        <ChipGroup
          label="Type"
          value={filters.type}
          options={options.type}
          onChange={uiActions.setType}
        />
        <ChipGroup
          label="Provides"
          value={filters.provides}
          options={options.provides}
          onChange={uiActions.setProvides}
        />
      </div>

      <div className="flex items-center gap-3 border-b border-l-4 border-b-line border-l-transparent px-4 py-1.5 text-xs text-muted">
        <SortButton
          k="name"
          label="Package"
          sort={filters.sort}
          className="ml-6 flex-1 text-left"
        />
        <SortButton
          k="needs"
          label="Needs"
          sort={filters.sort}
          className="w-10 text-right"
        />
        <SortButton
          k="needed_by"
          label="Needed by"
          sort={filters.sort}
          className="w-16 text-right"
        />
      </div>

      <ul
        ref={listRef}
        onKeyDown={onListKeyDown}
        className="min-h-0 flex-1 divide-y divide-line overflow-y-auto"
      >
        {items.length === 0 ? (
          <li className="px-4 py-10 text-center text-sm text-muted">
            No packages match.{" "}
            <button
              type="button"
              className="underline"
              onClick={uiActions.clearFilters}
            >
              Clear filters
            </button>
          </li>
        ) : (
          items.map((p) => (
            <Row
              key={p.id}
              pkg={p}
              match={matches.get(p.id)}
              selected={p.id === selectedId}
            />
          ))
        )}
      </ul>

      <p className="border-t border-line px-4 py-2 text-xs text-muted">
        Showing {items.length} of {nodes?.length ?? 0}
      </p>
    </section>
  );
}
