import { describe, expect, test } from "bun:test";
import { totalsOf } from "./analysis";
import { demanding, footprints, hubs, summarize } from "./insights";
import { build, pkg, exe } from "./testing";

describe("summarize", () => {
  test("counts each group", () => {
    const nodes = [
      pkg("mine", {
        on_request: true,
        executables: [exe("m")],
      }),
      pkg("dep"),
      pkg("gone", { removable: true, kind: "orphan" }),
      pkg("cask:app", { type: "cask" }),
    ];
    expect(summarize(nodes)).toEqual({
      formulae: 3,
      casks: 1,
      requested: 2,
      pulledIn: 2,
      removable: 1,
      commands: 1,
    });
  });
});

describe("footprints", () => {
  test("counts only what a package alone keeps alive", () => {
    const g = build(
      pkg("app", { on_request: true, needs: ["lib1", "lib2"] }),
      pkg("other", { on_request: true, needs: ["shared"] }),
      pkg("lib1", { needs: ["shared"] }),
      pkg("lib2", { needs: ["shared"] }),
      pkg("shared"),
    );
    const rows = footprints(g);
    expect(rows.find((r) => r.pkg.id === "app")).toMatchObject({
      pulls: 3,
      exclusive: 2,
    });
  });

  test("casks are included", () => {
    const g = build(pkg("cask:app", { type: "cask", needs: ["x"] }), pkg("x"));
    expect(footprints(g).map((r) => [r.pkg.id, r.exclusive])).toEqual([
      ["cask:app", 1],
    ]);
  });
});

describe("hubs", () => {
  test("most depended-on first, ties by name, skipping unused packages", () => {
    const g = build(
      pkg("a", { needs: ["z", "y"] }),
      pkg("b", { needs: ["z", "y"] }),
      pkg("c", { needs: ["z"] }),
      pkg("y"),
      pkg("z"),
    );
    const all = [...g.values()];
    expect(hubs(all, totalsOf(g)).map((p) => p.id)).toEqual(["z", "y"]);
    expect(hubs(all, totalsOf(g), 1)).toHaveLength(1);
  });

  test("counts indirect dependents too", () => {
    const g = build(
      pkg("a", { needs: ["b"] }),
      pkg("b", { needs: ["c"] }),
      pkg("c"),
    );
    expect(hubs([...g.values()], totalsOf(g)).map((p) => p.id)).toEqual([
      "c",
      "b",
    ]);
  });
});

describe("demanding", () => {
  test("rests on the most others first, ties by name, skipping packages with no dependencies", () => {
    const g = build(
      pkg("big", { needs: ["x", "y", "z"] }),
      pkg("mid", { needs: ["x", "y"] }),
      pkg("also-mid", { needs: ["x", "y"] }),
      pkg("x"),
      pkg("y"),
      pkg("z"),
    );
    const all = [...g.values()];
    expect(demanding(all, totalsOf(g)).map((p) => p.id)).toEqual([
      "big",
      "also-mid",
      "mid",
    ]);
    expect(demanding(all, totalsOf(g), 1)).toHaveLength(1);
  });

  test("counts indirect dependencies too", () => {
    const g = build(
      pkg("a", { needs: ["b"] }),
      pkg("b", { needs: ["c"] }),
      pkg("c"),
    );
    expect(demanding([...g.values()], totalsOf(g)).map((p) => p.id)).toEqual([
      "a",
      "b",
    ]);
  });
});
