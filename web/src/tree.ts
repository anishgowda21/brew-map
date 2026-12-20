import type { Direction, PkgMap } from "./analysis";
import type { Pkg } from "./types";

export interface TreeNode {
  pkg: Pkg;
  children: TreeNode[];
  repeated: boolean;
}

export function buildTree(byId: PkgMap, rootId: string, dir: Direction) {
  const rootPkg = byId.get(rootId);
  if (!rootPkg) return null;

  const seen = new Set<string>([rootId]);
  const visit = (pkg: Pkg, repeated: boolean): TreeNode => {
    if (repeated)
      return { pkg, children: [], repeated: pkg[dir].length > 0 };
    const kids = pkg[dir]
      .flatMap((id) => byId.get(id) ?? [])
      .sort(
        (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
      );
    return {
      pkg,
      repeated: false,
      children: kids.map((k) => {
        const again = seen.has(k.id);
        seen.add(k.id);
        return visit(k, again);
      }),
    };
  };

  return { root: visit(rootPkg, false), unique: seen.size };
}

export interface TreeRow {
  key: string;
  node: TreeNode;
  depth: number;
}

const childKey = (parent: string, c: TreeNode) =>
  `${parent}\0${c.pkg.id}`;

export function expandKeys(root: TreeNode, depth: number): Set<string> {
  const out = new Set<string>();
  const walk = (n: TreeNode, key: string, d: number) => {
    if (n.children.length === 0 || d >= depth) return;
    out.add(key);
    for (const c of n.children) walk(c, childKey(key, c), d + 1);
  };
  walk(root, root.pkg.id, 0);
  return out;
}

export function flattenTree(
  root: TreeNode,
  expanded: ReadonlySet<string>,
): TreeRow[] {
  const rows: TreeRow[] = [];
  const walk = (n: TreeNode, key: string, depth: number) => {
    rows.push({ key, node: n, depth });
    if (expanded.has(key))
      for (const c of n.children) walk(c, childKey(key, c), depth + 1);
  };
  walk(root, root.pkg.id, 0);
  return rows;
}
