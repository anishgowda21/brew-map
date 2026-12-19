import { describe, expect, test } from "bun:test";
import { reach, removableIds, removalImpact } from "./analysis";
import type { Pkg } from "./types";

const pkg = (id: string, over: Partial<Pkg> = {}): Pkg => ({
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

/** Builds the lookup and fills in `needed_by` from `needs`. */
function build(...pkgs: Pkg[]) {
  const byId = new Map(pkgs.map((p) => [p.id, p]));
  for (const p of pkgs)
    for (const t of p.needs) byId.get(t)!.needed_by.push(p.id);
  return byId;
}

const obj = (m: Map<string, number>) => Object.fromEntries(m);

describe("reach", () => {
  const g = build(
    pkg("a", { needs: ["b"] }),
    pkg("b", { needs: ["c"] }),
    pkg("c"),
    pkg("d", { needs: ["b"] }),
  );

  test("follows needs with shortest distance", () => {
    expect(obj(reach(g, "a", "needs"))).toEqual({ b: 1, c: 2 });
  });
  test("follows needed_by", () => {
    expect(obj(reach(g, "c", "needed_by"))).toEqual({ b: 1, a: 2, d: 2 });
  });
  test("respects maxDepth", () => {
    expect(obj(reach(g, "a", "needs", 1))).toEqual({ b: 1 });
  });
  test("terminates on cycles", () => {
    const c = build(pkg("x", { needs: ["y"] }), pkg("y", { needs: ["x"] }));
    expect(obj(reach(c, "x", "needs"))).toEqual({ y: 1 });
  });
});

describe("removableIds", () => {
  test("dependency cycle nobody reaches is removable", () => {
    const g = build(
      pkg("app", { on_request: true, needs: ["lib"] }),
      pkg("lib"),
      pkg("g", { needs: ["h"] }),
      pkg("h", { needs: ["g"] }),
    );
    expect([...removableIds(g)].sort()).toEqual(["g", "h"]);
  });

  test("a chain only a removable package needs is removable too", () => {
    const g = build(pkg("e", { needs: ["f"] }), pkg("f"));
    expect([...removableIds(g)].sort()).toEqual(["e", "f"]);
  });

  test("casks are roots", () => {
    const g = build(pkg("cask:app", { type: "cask", needs: ["x"] }), pkg("x"));
    expect(removableIds(g).size).toBe(0);
  });
});

describe("removalImpact", () => {
  const g = build(
    pkg("app", { on_request: true, needs: ["lib1", "lib2"] }),
    pkg("other", { on_request: true, needs: ["shared"] }),
    pkg("lib1", { needs: ["shared"] }),
    pkg("lib2", { needs: ["shared"] }),
    pkg("shared"),
    pkg("old"), // already removable
  );

  test("lists dependents that break and what would be freed", () => {
    expect(removalImpact(g, "lib1")).toEqual({
      breaks: ["app"],
      freed: ["lib2"],
    });
  });

  test("removing a widely shared package breaks everything above it", () => {
    expect(removalImpact(g, "shared")).toEqual({
      breaks: ["app", "lib1", "lib2", "other"],
      freed: [],
    });
  });

  test("does not report what was already removable", () => {
    expect(removalImpact(g, "lib1").freed).not.toContain("old");
  });
});
