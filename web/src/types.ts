export type PkgType = "formula" | "cask";
export type PkgKind = "orphan" | "leaf" | "shared";

export interface Executable {
  name: string;
  path: string;
  type: "linked" | "keg_only";
}

export interface Pkg {
  id: string;
  name: string;
  type: PkgType;
  kind: PkgKind; //orphan = brew autoremove would take it; shared = needed by, or recorded by, other packages
  tap?: string;
  desc?: string;
  homepage?: string;
  version?: string;
  installed_at?: number; // Unix seconds
  on_request: boolean;
  removable: boolean; // `brew autoremove` would take it
  held_by?: string[];
  needs: string[];
  needed_by: string[];
  executables: Executable[];
}

export interface Graph {
  version: number;
  generated_at: string; // RFC 3339
  nodes: Pkg[];
}

export const isLinked = (e: Executable) => e.type === "linked";
