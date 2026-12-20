import { isLinked, type Pkg } from "./types";

export type CmdSortKey = "name" | "package";
export interface CmdFilters {
  query: string;
  conflictsOnly: boolean;
  unlinkedOnly: boolean;
  sort: { key: CmdSortKey; dir: 1 | -1 };
}

export interface Rival {
  id: string;
  name: string;
  /** Whether that package's copy is the one linked into Homebrew's bin folder. */
  linked: boolean;
}

export interface CommandRow {
  key: string;
  name: string;
  path: string;
  pkgId: string;
  pkgName: string;
  pkgType: Pkg["type"];
  /** Linked into Homebrew's bin folder, so typing the name runs this one. */
  linked: boolean;
  /** Other packages that install a command with the same name. */
  others: Rival[];
  // lowercased once, so typing doesn't re-lowercase thousands of strings
  _name: string;
  _pkg: string;
  _path: string;
}

const cmp = (a: string, b: string) => a.localeCompare(b);

export function buildCommandRows(nodes: readonly Pkg[]) {
  const providers = new Map<string, Map<string, Rival>>(); // command -> pkg id -> provider
  for (const p of nodes) {
    for (const e of p.executables) {
      let m = providers.get(e.name);
      if (!m) providers.set(e.name, (m = new Map()));
      m.set(p.id, {
        id: p.id,
        name: p.name,
        linked: (m.get(p.id)?.linked ?? false) || isLinked(e),
      });
    }
  }

  const rows: CommandRow[] = [];
  const packages = new Set<string>();
  let unlinked = 0;
  for (const p of nodes) {
    for (const e of p.executables) {
      packages.add(p.id);
      const linked = isLinked(e);
      if (!linked) unlinked++;
      rows.push({
        key: `${p.id}\0${e.path}`,
        name: e.name,
        path: e.path,
        pkgId: p.id,
        pkgName: p.name,
        pkgType: p.type,
        linked,
        others: [...providers.get(e.name)!.values()]
          .filter((r) => r.id !== p.id)
          .sort((a, b) => cmp(a.name, b.name)),
        _name: e.name.toLowerCase(),
        _pkg: p.name.toLowerCase(),
        _path: e.path.toLowerCase(),
      });
    }
  }

  let conflictNames = 0;
  for (const m of providers.values()) if (m.size > 1) conflictNames++;
  return { rows, packages: packages.size, conflictNames, unlinked };
}

/** Lower is better. -1 means no match. `q` must be trimmed and lowercased. */
function tier(r: CommandRow, q: string): number {
  if (r._name === q) return 0;
  if (r._name.startsWith(q)) return 1;
  if (r._name.includes(q)) return 2;
  if (r._pkg.includes(q)) return 3;
  if (r._path.includes(q)) return 4;
  return -1;
}

export function filterCommands(
  rows: readonly CommandRow[],
  f: CmdFilters,
): CommandRow[] {
  const q = f.query.trim().toLowerCase();
  const tiers = new Map<string, number>();
  const items: CommandRow[] = [];

  for (const r of rows) {
    if (f.conflictsOnly && r.others.length === 0) continue;
    if (f.unlinkedOnly && r.linked) continue;
    if (q) {
      const t = tier(r, q);
      if (t < 0) continue;
      tiers.set(r.key, t);
    }
    items.push(r);
  }

  const { key, dir } = f.sort;
  items.sort((a, b) => {
    if (q) {
      const d = tiers.get(a.key)! - tiers.get(b.key)!;
      if (d) return d;
    }
    const primary =
      key === "name" ? cmp(a.name, b.name) : cmp(a.pkgName, b.pkgName);
    return (
      primary * dir ||
      cmp(a.name, b.name) ||
      cmp(a.pkgName, b.pkgName) ||
      cmp(a.path, b.path)
    );
  });
  return items;
}
