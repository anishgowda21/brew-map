import {
  isRoot,
  reach,
  reachableFromRoots,
  type PkgMap,
  type Totals,
} from "./analysis";
import type { Pkg } from "./types";

export interface Stats {
  formulae: number;
  casks: number;
  requested: number;
  pulledIn: number;
  removable: number;
  commands: number;
}

export function summarize(nodes: readonly Pkg[]): Stats {
  const s: Stats = {
    formulae: 0,
    casks: 0,
    requested: 0,
    pulledIn: 0,
    removable: 0,
    commands: 0,
  };
  for (const p of nodes) {
    if (p.type === "cask") s.casks++;
    else s.formulae++;
    if (isRoot(p)) s.requested++;
    if (p.type === "formula" && !p.on_request) s.pulledIn++;
    if (p.removable) s.removable++;
    s.commands += p.executables.length;
  }
  return s;
}

export interface FootprintRow {
  pkg: Pkg;
  pulls: number;
  exclusive: number;
  dependents: number;
}

export function footprints(byId: PkgMap): FootprintRow[] {
  const all = reachableFromRoots(byId);
  const rows: FootprintRow[] = [];
  for (const p of byId.values()) {
    if (!isRoot(p)) continue;
    const without = reachableFromRoots(byId, new Set(), p.id);
    let exclusive = 0;
    for (const id of all) if (!without.has(id)) exclusive++;
    rows.push({
      pkg: p,
      pulls: reach(byId, p.id, "needs").size,
      exclusive,
      dependents: p.needed_by.length,
    });
  }
  return rows.sort(
    (a, b) =>
      b.exclusive - a.exclusive ||
      b.pulls - a.pulls ||
      a.pkg.name.localeCompare(b.pkg.name),
  );
}

type TotalsMap = ReadonlyMap<string, Totals>;

/** The packages the most others rest on, directly or through other packages. */
export function hubs(
  nodes: readonly Pkg[],
  totals: TotalsMap,
  limit = 10,
): Pkg[] {
  const n = (p: Pkg) => totals.get(p.id)?.neededBy ?? 0;
  return nodes
    .filter((p) => n(p) > 0)
    .sort((a, b) => n(b) - n(a) || a.name.localeCompare(b.name))
    .slice(0, limit);
}

/** The packages that rest on the most others, directly or through other packages. */
export function demanding(
  nodes: readonly Pkg[],
  totals: TotalsMap,
  limit = 10,
): Pkg[] {
  const n = (p: Pkg) => totals.get(p.id)?.needs ?? 0;
  return nodes
    .filter((p) => n(p) > 0)
    .sort((a, b) => n(b) - n(a) || a.name.localeCompare(b.name))
    .slice(0, limit);
}
