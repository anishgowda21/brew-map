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

/** Packages some root still needs. Anything in `skip` is treated as uninstalled. */
function reachableFromRoots(
  byId: PkgMap,
  skip: ReadonlySet<string> = new Set(),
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
    for (const t of byId.get(stack.pop()!)?.needs ?? []) {
      if (!skip.has(t) && !seen.has(t)) {
        seen.add(t);
        stack.push(t);
      }
    }
  }
  return seen;
}

/** What `brew autoremove` would take. Mirrors the server's `removable` flag. */
export function removableIds(byId: PkgMap): Set<string> {
  const keep = reachableFromRoots(byId);
  return new Set([...byId.keys()].filter((id) => !keep.has(id)));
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
  const stillNeeded = reachableFromRoots(byId, gone);
  const alreadyRemovable = removableIds(byId);
  const freed = [...byId.keys()].filter(
    (p) => !gone.has(p) && !stillNeeded.has(p) && !alreadyRemovable.has(p),
  );
  return { breaks: breaks.sort(), freed: freed.sort() };
}
