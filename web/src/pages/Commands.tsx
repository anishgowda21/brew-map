import { useEffect, useMemo, useRef } from "react";
import { useShallow } from "zustand/react/shallow";
import CommandsTable from "../components/CommandsTable";
import { buildCommandRows, filterCommands } from "../commands";
import { plural } from "../lib/format";
import { useGraphStore } from "../store/graph";
import { cmdActions, useCmdStore } from "../store/commands";

const chip = (on: boolean) =>
  `rounded-full border px-3 py-1 text-xs font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-1 focus-visible:ring-offset-surface ${
    on ? "border-ink bg-ink text-bg" : "border-line bg-surface hover:border-ink"
  }`;

export default function CommandsPage() {
  const nodes = useGraphStore((s) => s.graph?.nodes);
  const filters = useCmdStore(
    useShallow((s) => ({
      query: s.query,
      conflictsOnly: s.conflictsOnly,
      unlinkedOnly: s.unlinkedOnly,
      sort: s.sort,
    })),
  );
  const searchRef = useRef<HTMLInputElement>(null);

  const built = useMemo(() => buildCommandRows(nodes ?? []), [nodes]);
  const items = useMemo(
    () => filterCommands(built.rows, filters),
    [built.rows, filters],
  );

  // "/" jumps to search, like on the Packages page.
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

  const count = (on: boolean, n: number) => (
    <span className={`tabular-nums ${on ? "opacity-70" : "text-muted"}`}>
      {n}
    </span>
  );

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
          className={chip(filters.conflictsOnly)}
        >
          Same name in 2+ packages{" "}
          {count(filters.conflictsOnly, built.conflictNames)}
        </button>
        <button
          type="button"
          aria-pressed={filters.unlinkedOnly}
          onClick={cmdActions.toggleUnlinked}
          className={chip(filters.unlinkedOnly)}
        >
          Not on PATH {count(filters.unlinkedOnly, built.unlinked)}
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
        "Not on PATH" means Homebrew didn't link the command into its bin
        folder: the package is keg-only, or another package already owns that
        name. Run those by their full path. Your shell can still pick a
        different program with the same name earlier in PATH (for example one in
        /usr/bin), and this page can't see that.
      </p>
    </div>
  );
}
