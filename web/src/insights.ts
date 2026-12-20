import {
  isRoot,
  reach,
  reachableFromRoots,
  type PkgMap,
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

export function hubs(nodes: readonly Pkg[], limit = 10): Pkg[] {
  return nodes
    .filter((p) => p.needed_by.length > 0)
    .sort(
      (a, b) =>
        b.needed_by.length - a.needed_by.length ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
}

/** The packages that need the most others. */
export function demanding(nodes: readonly Pkg[], limit = 10): Pkg[] {
  return nodes
    .filter((p) => p.needs.length > 0)
    .sort(
      (a, b) =>
        b.needs.length - a.needs.length ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit);
}
