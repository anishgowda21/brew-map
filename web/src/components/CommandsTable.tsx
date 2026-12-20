import { memo, useEffect, useRef } from "react";
import { Link } from "react-router";
import { useVirtualizer } from "@tanstack/react-virtual";
import type { CmdFilters, CmdSortKey, CommandRow } from "../commands";
import { pkgPath } from "../lib/routes";
import { cmdActions } from "../store/commands";
import CopyButton from "./CopyButton";
import { PkgShape } from "./PkgShape";

const ROW_H = 40;
const GRID =
  "grid grid-cols-[minmax(12rem,22rem)_minmax(9rem,16rem)_minmax(0,1fr)_6.5rem] items-center gap-3 px-4";

const Row = memo(function Row({
  row,
  index,
  start,
}: {
  row: CommandRow;
  index: number;
  start: number;
}) {
  return (
    <div
      role="row"
      aria-rowindex={index + 2}
      className={`${GRID} absolute left-0 top-0 w-full border-b border-line hover:bg-soft`}
      style={{ height: ROW_H, transform: `translateY(${start}px)` }}
    >
      <div role="cell" className="flex min-w-0 items-center gap-2">
        <code
          title={row.name}
          className="min-w-0 truncate font-mono text-sm font-medium"
        >
          {row.name}
        </code>
        {!row.linked && (
          <span
            title="Not linked into Homebrew's bin folder, so typing the name won't run this one. Either the package is keg-only or another package already owns this name. Run it by its full path."
            className="shrink-0 rounded-full border border-line px-2 text-xs text-muted"
          >
            not on PATH
          </span>
        )}
        {row.others.length > 0 && (
          <button
            type="button"
            title={`Also installed by ${row.others.map((o) => (o.linked ? `${o.name} (linked)` : o.name)).join(", ")}. Click to show them all.`}
            onClick={() => cmdActions.setQuery(row.name)}
            className="shrink-0 rounded-full border border-needed px-2 text-xs font-medium text-needed-ink hover:bg-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            also in {row.others.length}
          </button>
        )}
      </div>
      <div role="cell" className="min-w-0">
        <Link
          to={pkgPath(row.pkgId, "commands")}
          className="inline-flex max-w-full items-center gap-2 rounded hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          <PkgShape pkg={{ type: row.pkgType, removable: false }} />
          <span className="truncate font-mono text-xs">{row.pkgName}</span>
        </Link>
      </div>
      <code
        role="cell"
        title={row.path}
        className="truncate font-mono text-xs text-muted"
      >
        {row.path}
      </code>
      <div role="cell" className="justify-self-end">
        <CopyButton text={row.path} label="Copy path" />
      </div>
    </div>
  );
});

function SortHead({
  k,
  label,
  sort,
}: {
  k: CmdSortKey;
  label: string;
  sort: CmdFilters["sort"];
}) {
  const active = sort.key === k;
  return (
    <button
      type="button"
      role="columnheader"
      aria-sort={
        active ? (sort.dir === 1 ? "ascending" : "descending") : "none"
      }
      onClick={() => cmdActions.toggleSort(k)}
      className={`justify-self-start hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
        active ? "font-medium text-ink" : ""
      }`}
    >
      {label}
      {active && <span aria-hidden> {sort.dir === 1 ? "↑" : "↓"}</span>}
    </button>
  );
}

export default function CommandsTable({
  rows,
  sort,
}: {
  rows: CommandRow[];
  sort: CmdFilters["sort"];
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_H,
    overscan: 12,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [rows]);

  return (
    <div
      role="table"
      aria-label="Commands"
      aria-rowcount={rows.length + 1}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div
        role="row"
        className={`${GRID} shrink-0 overflow-y-hidden border-b border-line bg-surface py-1.5 text-xs text-muted [scrollbar-gutter:stable]`}
      >
        <SortHead k="name" label="Command" sort={sort} />
        <SortHead k="package" label="Package" sort={sort} />
        <span role="columnheader">Path</span>
        <span role="columnheader" className="sr-only">
          Actions
        </span>
      </div>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]"
      >
        <div
          className="relative w-full"
          style={{ height: virtualizer.getTotalSize() }}
        >
          {virtualizer.getVirtualItems().map((v) => (
            <Row
              key={rows[v.index].key}
              row={rows[v.index]}
              index={v.index}
              start={v.start}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
