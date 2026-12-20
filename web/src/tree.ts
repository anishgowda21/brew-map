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
