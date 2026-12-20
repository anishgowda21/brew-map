import type { Pkg } from "./types";

export type Direction = "needs" | "needed_by";
export type PkgMap = ReadonlyMap<string, Pkg>;

/** Casks and packages you asked for are what `brew autoremove` keeps. */
export const isRoot = (p: Pkg) => p.type === "cask" || p.on_request;

/** Shortest distance from `start` to every package reachable in `dir` (start excluded). */
export function reach(
  byId: PkgMap,
  start: string,
  dir: Direction,
  maxDepth = Infinity,
): Map<string, number> {
  const dist = new Map<string, number>();
  let frontier = [start];
  for (let d = 1; d <= maxDepth && frontier.length > 0; d++) {
    const next: string[] = [];
    for (const id of frontier) {
      for (const t of byId.get(id)?.[dir] ?? []) {
        if (t === start || dist.has(t)) continue;
        dist.set(t, d);
        next.push(t);
      }
    }
    frontier = next;
  }
  return dist;
}

/**
 * Packages some root still needs. Packages in `skip` count as uninstalled, and the
 * dependencies of `noExpand` are ignored (the package itself is still counted).
 */
export function reachableFromRoots(
  byId: PkgMap,
  skip: ReadonlySet<string> = new Set(),
  noExpand?: string,
): Set<string> {
  const seen = new Set<string>();
  const stack: string[] = [];
  for (const p of byId.values()) {
    if (isRoot(p) && !skip.has(p.id)) {
      seen.add(p.id);
      stack.push(p.id);
    }
  }
  while (stack.length > 0) {
    const id = stack.pop()!;
    if (id === noExpand) continue;
    for (const t of byId.get(id)?.needs ?? []) {
      if (!skip.has(t) && !seen.has(t)) {
        seen.add(t);
        stack.push(t);
      }
    }
  }
  return seen;
}

export interface RemovalImpact {
  /** Packages that depend (directly or not) on the one you remove, so they'd break. */
  breaks: string[];
  /** If you uninstall the package and everything in `breaks`, autoremove could also take these. */
  freed: string[];
}

export function removalImpact(byId: PkgMap, id: string): RemovalImpact {
  const breaks = [...reach(byId, id, "needed_by").keys()];
  const gone = new Set([id, ...breaks]);
  const keptNow = reachableFromRoots(byId);
  const stillNeeded = reachableFromRoots(byId, gone);
  // Only packages the visible edges say are kept can be freed. A package that is alive for a reason
  // we can't see (another package's install record) is never claimed as freed.
  const freed = [...byId.values()]
    .filter(
      (p) => keptNow.has(p.id) && !gone.has(p.id) && !stillNeeded.has(p.id),
    )
    .map((p) => p.id);
  return { breaks: breaks.sort(), freed: freed.sort() };
}

export interface Totals {
  /** Everything it needs, following links all the way down. */
  needs: number;
  /** Everything that needs it, following links all the way up. */
  neededBy: number;
}

export function totalsOf(byId: PkgMap): Map<string, Totals> {
  const out = new Map<string, Totals>();
  for (const id of byId.keys()) {
    out.set(id, {
      needs: reach(byId, id, "needs").size,
      neededBy: reach(byId, id, "needed_by").size,
    });
  }
  return out;
}
