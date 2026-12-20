import { describe, expect, test } from "bun:test";
import {
  oldestLeaves,
  removableRows,
  uninstallCommand,
  usesCommand,
} from "./cleanup";
import { build, pkg } from "./testing";

describe("removableRows", () => {
  test("lists removable packages by name and says what still needs each", () => {
    const g = build(
      pkg("f", { removable: true, kind: "shared" }),
      pkg("e", { removable: true, kind: "orphan", needs: ["f"] }),
      pkg("keep", { on_request: true }),
    );
    const rows = removableRows([...g.values()], g);
    expect(rows.map((r) => r.pkg.name)).toEqual(["e", "f"]);
    expect(rows.map((r) => r.via)).toEqual([[], ["e"]]);
  });

  test("nothing removable gives an empty list", () => {
    const g = build(pkg("a", { on_request: true }));
    expect(removableRows([...g.values()], g)).toEqual([]);
  });
});

describe("oldestLeaves", () => {
  test("oldest first, undated last, excluding removable and shared packages", () => {
    const nodes = [
      pkg("new", { installed_at: 3000 }),
      pkg("undated"),
      pkg("old", { installed_at: 1000 }),
      pkg("shared", { kind: "shared", installed_at: 500 }),
      pkg("orphan", {
        removable: true,
        kind: "orphan",
        installed_at: 100,
      }),
    ];
    expect(oldestLeaves(nodes).map((p) => p.name)).toEqual([
      "old",
      "new",
      "undated",
    ]);
  });
});

describe("commands", () => {
  test("formulae use their full name", () => {
    const p = pkg("user/tap/tool");
    expect(uninstallCommand(p)).toBe("brew uninstall user/tap/tool");
    expect(usesCommand(p)).toBe("brew uses --installed user/tap/tool");
  });

  test("casks need --cask and have no `uses`", () => {
    const c = pkg("cask:app", { name: "app", type: "cask" });
    expect(uninstallCommand(c)).toBe("brew uninstall --cask app");
    expect(usesCommand(c)).toBeNull();
  });
});
