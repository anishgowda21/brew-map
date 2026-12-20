import type { Pkg } from "./types";

export type StatusFilter = "all" | "removable" | "leaf" | "shared";
export type TypeFilter = "all" | "formula" | "cask";
export type ProvidesFilter = "all" | "commands";
export type SortKey = "name" | "needs" | "needed_by";

export interface Filters {
  query: string;
  status: StatusFilter;
  type: TypeFilter;
  provides: ProvidesFilter;
  sort: { key: SortKey; dir: 1 | -1 };
}

/** Why a package matched the search box. Lower tier ranks higher. */
export interface Match {
  tier: number;
  via: "name" | "command" | "desc";
  text?: string;
}

interface Index {
  name: string;
  desc: string;
  cmds: string[];
}

// Lowercased once per package object, not on every keystroke.
const indexes = new WeakMap<Pkg, Index>();
function indexOf(p: Pkg): Index {
  let i = indexes.get(p);
  if (!i) {
    i = {
      name: p.name.toLowerCase(),
      desc: (p.desc ?? "").toLowerCase(),
      cmds: p.executables.map((e) => e.name.toLowerCase()),
    };
    indexes.set(p, i);
  }
  return i;
}

/** The chip filters (everything except the search text and sort). */
export function passes(
  p: Pkg,
  f: Pick<Filters, "status" | "type" | "provides">,
): boolean {
  if (f.status === "removable" && !p.removable) return false;
  if ((f.status === "leaf" || f.status === "shared") && p.kind !== f.status)
    return false;
  if (f.type !== "all" && p.type !== f.type) return false;
  if (f.provides === "commands" && p.executables.length === 0) return false;
  return true;
}

/** `q` must already be trimmed and lowercased. */
export function matchQuery(p: Pkg, q: string): Match | null {
  const i = indexOf(p);
  if (i.name === q) return { tier: 0, via: "name" };
  if (i.name.startsWith(q)) return { tier: 1, via: "name" };
  if (i.name.includes(q)) return { tier: 2, via: "name" };

  const cmd = (tier: number, k: number): Match => ({
    tier,
    via: "command",
    text: p.executables[k].name,
  });
  let k = i.cmds.indexOf(q);
  if (k >= 0) return cmd(3, k);
  k = i.cmds.findIndex((c) => c.startsWith(q));
  if (k >= 0) return cmd(4, k);
  k = i.cmds.findIndex((c) => c.includes(q));
  if (k >= 0) return cmd(5, k);

  if (i.desc.includes(q)) return { tier: 6, via: "desc" };
  return null;
}

export function filterPackages(nodes: readonly Pkg[], f: Filters) {
  const q = f.query.trim().toLowerCase();
  const matches = new Map<string, Match>();
  const items: Pkg[] = [];

  for (const p of nodes) {
    if (!passes(p, f)) continue;
    if (q) {
      const m = matchQuery(p, q);
      if (!m) continue;
      matches.set(p.id, m);
    }
    items.push(p);
  }

  const { key, dir } = f.sort;
  items.sort((a, b) => {
    if (q) {
      const d = matches.get(a.id)!.tier - matches.get(b.id)!.tier;
      if (d) return d;
    }
    const d =
      key === "name"
        ? a.name.localeCompare(b.name) * dir
        : (key === "needs"
            ? a.needs.length - b.needs.length
            : a.needed_by.length - b.needed_by.length) * dir;
    return d || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
  });

  return { items, matches };
}
