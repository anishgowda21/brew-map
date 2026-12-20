import type { PkgMap } from "./analysis";
import { plural } from "./lib/format";
import type { Pkg } from "./types";

export interface Status {
  tone: "removable" | "leaf" | "shared";
  text: string;
  because?: string[];
}

const NAMES_SHOWN = 8;

export function describeStatus(p: Pkg, byId: PkgMap): Status {
  if (p.removable) {
    if (p.needed_by.length === 0) {
      return {
        tone: "removable",
        text: "Removable. It came in as a dependency and nothing installed needs it any more.",
      };
    }
    return {
      tone: "removable",
      text: "Removable. Only packages that brew autoremove would also remove still need it:",
      because: p.needed_by.map((id) => byId.get(id)?.name ?? id),
    };
  }
  if (p.needed_by.length > 0) {
    return {
      tone: "shared",
      text: `${plural(p.needed_by.length, "installed package needs", "installed packages need")} it.`,
    };
  }
  if (p.type === "cask")
    return { tone: "leaf", text: "Installed cask. Nothing depends on it." };

  if (!p.on_request) {
    const holders = p.held_by ?? [];
    if (holders.length === 0) {
      return {
        tone: "shared",
        text: "No package declares it directly, but other packages' install records still list it, so brew autoremove keeps it.",
      };
    }
    const names = holders.map((id) => byId.get(id)?.name ?? id);
    return {
      tone: "shared",
      text: `No package declares it directly, but the install records of ${plural(holders.length, "package")} still list it, so brew autoremove keeps it:`,
      because:
        names.length > NAMES_SHOWN
          ? [...names.slice(0, NAMES_SHOWN), `and ${names.length - NAMES_SHOWN} more`]
          : names,
    };
  }
  return { tone: "leaf", text: "Installed by you. Nothing else needs it." };
}
