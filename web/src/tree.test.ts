import { describe, expect, test } from "bun:test";
import { buildTree } from "./tree";
import { build, pkg } from "./testing";

describe("buildTree", () => {
  test("unknown package gives null", () => {
    expect(buildTree(build(pkg("a")), "nope", "needs")).toBeNull();
  });

  test("shared dependency is repeated", () => {
    const g = build(
      pkg("a", { needs: ["b", "c"] }),
      pkg("b", { needs: ["d"] }),
      pkg("c", { needs: ["d"] }),
      pkg("d", { needs: ["e"] }),
      pkg("e"),
    );
    const t = buildTree(g, "a", "needs")!;
    expect(t.unique).toBe(5);
    expect(t.root.children[1].children[0].repeated).toBe(true);
  });

  test("cycles terminate", () => {
    const g = build(
      pkg("a", { needs: ["b"] }),
      pkg("b", { needs: ["a"] }),
    );
    const t = buildTree(g, "a", "needs")!;
    expect(t.unique).toBe(2);
    expect(t.root.children[0].children[0].repeated).toBe(true);
  });
});
