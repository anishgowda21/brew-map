import { describe, expect, test } from "bun:test";
import { reach, removalImpact, totalsOf } from "./analysis";
import { build, pkg } from "./testing";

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

describe("removalImpact", () => {
  const g = build(
    pkg("app", { on_request: true, needs: ["lib1", "lib2"] }),
    pkg("other", { on_request: true, needs: ["shared"] }),
    pkg("lib1", { needs: ["shared"] }),
    pkg("lib2", { needs: ["shared"] }),
    pkg("shared"),
    pkg("old", { removable: true }),
  );

  test("lists dependents that break and what would be freed", () => {
    expect(removalImpact(g, "lib1")).toEqual({
      breaks: ["app"],
      recorded: [],
      freed: ["lib2"],
    });
  });

  test("removing a widely shared package breaks everything above it", () => {
    expect(removalImpact(g, "shared")).toEqual({
      breaks: ["app", "lib1", "lib2", "other"],
      recorded: [],
      freed: [],
    });
  });

  test("does not report what was already removable", () => {
    expect(removalImpact(g, "lib1").freed).not.toContain("old");
  });

  test("frees a dependency cycle that only the removed package kept alive", () => {
    const g = build(
      pkg("app", { on_request: true, needs: ["a"] }),
      pkg("a", { needs: ["b"] }),
      pkg("b", { needs: ["a"] }),
    );
    expect(removalImpact(g, "app")).toEqual({
      breaks: [],
      recorded: [],
      freed: ["a", "b"],
    });
  });

  test("removing a cask frees the formulae only it needed", () => {
    const g = build(pkg("cask:app", { type: "cask", needs: ["x"] }), pkg("x"));
    expect(removalImpact(g, "cask:app")).toEqual({
      breaks: [],
      recorded: [],
      freed: ["x"],
    });
  });

  test("does not claim a package that is alive only through install records", () => {
    // `kept` has no visible dependents, yet the server says it isn't removable.
    const g = build(
      pkg("app", { on_request: true, needs: ["x"] }),
      pkg("x"),
      pkg("kept", { kind: "shared" }),
    );
    expect(removalImpact(g, "app")).toEqual({
      breaks: [],
      recorded: [],
      freed: ["x"],
    });
  });

  test("install records count even though no edge shows them", () => {
    const g = build(
      pkg("app", { on_request: true, needs: ["holder"] }),
      pkg("holder"),
      pkg("kept", { kind: "shared", held_by: ["holder"] }),
    );
    expect(removalImpact(g, "kept")).toEqual({
      breaks: [],
      recorded: ["holder"],
      freed: [],
    });
  });
});

describe("totalsOf", () => {
  test("counts everything reachable each way", () => {
    const g = build(
      pkg("a", { needs: ["b"] }),
      pkg("b", { needs: ["c"] }),
      pkg("c"),
    );
    expect(totalsOf(g).get("a")).toEqual({ needs: 2, neededBy: 0 });
    expect(totalsOf(g).get("b")).toEqual({ needs: 1, neededBy: 1 });
    expect(totalsOf(g).get("c")).toEqual({ needs: 0, neededBy: 2 });
  });
});
