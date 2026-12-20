import { useEffect, useMemo, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import { buildCommandRows, filterCommands } from "../commands";
import CommandsTable from "../components/CommandsTable";
import { plural } from "../lib/format";
import { cmdActions, useCmdStore } from "../store/commands";
import { useGraphStore } from "../store/graph";

export default function CommandsPage() {
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const filters = useCmdStore(
    useShallow((s) => ({
      query: s.query,
      conflictsOnly: s.conflictsOnly,
      sort: s.sort,
    })),
  );
  const searchRef = useRef<HTMLInputElement>(null);

  const built = useMemo(() => buildCommandRows(nodes ?? []), [nodes]);
  const items = useMemo(
    () => filterCommands(built.rows, filters),
    [built.rows, filters],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        (e.target as HTMLElement).matches(
          "input, textarea, select, [contenteditable]",
        )
      )
        return;
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line bg-surface px-4 py-2">
        <label htmlFor="cmd-search" className="sr-only">
          Search commands
        </label>
        <input
          ref={searchRef}
          id="cmd-search"
          type="search"
          autoComplete="off"
          spellCheck={false}
          placeholder="Search commands, packages, paths (/)"
          value={filters.query}
          onChange={(e) => cmdActions.setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && cmdActions.setQuery("")}
          className="w-full max-w-md rounded-md border border-line bg-bg px-3 py-2 text-sm placeholder:text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        />
        <button
          type="button"
          aria-pressed={filters.conflictsOnly}
          onClick={cmdActions.toggleConflicts}
          className={`rounded-full border px-3 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 focus-visible:ring-offset-surface ${
            filters.conflictsOnly
              ? "border-ink bg-ink text-bg"
              : "border-line bg-surface hover:border-ink"
          }`}
        >
          Same name in 2+ packages{" "}
          <span
            className={`tabular-nums ${
              filters.conflictsOnly ? "opacity-70" : "text-muted"
            }`}
          >
            {built.conflictNames}
          </span>
        </button>
        <p className="ml-auto text-xs text-muted">
          Showing {items.length} of {built.rows.length} commands from{" "}
          {plural(built.packages, "package")}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="p-10 text-center text-sm text-muted">
          {built.rows.length === 0 ? (
            "None of your installed packages put commands in a bin folder."
          ) : (
            <>
              No commands match.{" "}
              <button
                type="button"
                className="underline"
                onClick={cmdActions.clear}
              >
                Clear filters
              </button>
            </>
          )}
        </div>
      ) : (
        <CommandsTable rows={items} sort={filters.sort} />
      )}

      <p className="shrink-0 border-t border-line px-4 py-2 text-xs text-muted">
        A name provided by two packages usually means only one of them is linked
        into your PATH (or neither, if it's keg-only). The server doesn't report
        link status yet, so this page can't say which one wins.
      </p>
    </div>
  );
}
