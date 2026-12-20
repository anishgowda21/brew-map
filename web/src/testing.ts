import type { Executable, Pkg } from "./types";

export const pkg = (id: string, over: Partial<Pkg> = {}): Pkg => ({
  id,
  name: id,
  type: "formula",
  kind: "leaf",
  on_request: false,
  removable: false,
  needs: [],
  needed_by: [],
  executables: [],
  ...over,
});

export const exe = (
  name: string,
  dir = name,
  type: Executable["type"] = "linked",
): Executable => ({
  name,
  path: `/opt/homebrew/opt/${dir}/bin/${name}`,
  type,
});

/** Builds the lookup and fills in `needed_by` from `needs`. */
export function build(...pkgs: Pkg[]) {
  const byId = new Map(pkgs.map((p) => [p.id, p]));
  for (const p of pkgs)
    for (const t of p.needs) byId.get(t)!.needed_by.push(p.id);
  return byId;
}
