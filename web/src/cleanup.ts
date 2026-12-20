import type { PkgMap } from "./analysis";
import type { Pkg } from "./types";

const byName = (a: Pkg, b: Pkg) =>
  a.name.localeCompare(b.name) || a.id.localeCompare(b.id);

export interface RemovableRow {
  pkg: Pkg;
  via: string[];
}

export function removableRows(
  nodes: readonly Pkg[],
  byId: PkgMap,
): RemovableRow[] {
  return nodes
    .filter((p) => p.removable)
    .sort(byName)
    .map((pkg) => ({
      pkg,
      via: pkg.needed_by
        .map((id) => byId.get(id)?.name ?? id)
        .sort((a, b) => a.localeCompare(b)),
    }));
}

export function oldestLeaves(nodes: readonly Pkg[]): Pkg[] {
  return nodes
    .filter((p) => p.kind === "leaf" && !p.removable)
    .sort(
      (a, b) =>
        (a.installed_at ?? Infinity) - (b.installed_at ?? Infinity) ||
        byName(a, b),
    );
}

export const uninstallCommand = (p: Pkg) =>
  p.type === "cask"
    ? `brew uninstall --cask ${p.name}`
    : `brew uninstall ${p.id}`;

export const usesCommand = (p: Pkg) =>
  p.type === "cask" ? null : `brew uses --installed ${p.id}`;
