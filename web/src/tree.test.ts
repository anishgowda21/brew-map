import { describe, expect, test } from "bun:test";
import {
  buildTree,
  expandKeys,
  flattenTree,
  type TreeRow,
} from "./tree";
import { build, pkg } from "./testing";

const diamond = () =>
  build(
    pkg("a", { needs: ["b", "c"] }),
    pkg("b", { needs: ["d"] }),
    pkg("c", { needs: ["d"] }),
    pkg("d", { needs: ["e"] }),
    pkg("e"),
  );

describe("buildTree", () => {
  test("unknown package gives null", () => {
    expect(buildTree(build(pkg("a")), "nope", "needs")).toBeNull();
  });

  test("a shared dependency is expanded once, then marked repeated", () => {
    const t = buildTree(diamond(), "a", "needs")!;
    expect(t.unique).toBe(5);
    const [b, c] = t.root.children;
    expect(b.children[0]).toMatchObject({ repeated: false });
    expect(b.children[0].children).toHaveLength(1);
    expect(c.children[0]).toMatchObject({ repeated: true, children: [] });
  });

  test("a leaf seen twice is not flagged as repeated", () => {
    const g = build(
      pkg("a", { needs: ["b", "c"] }),
      pkg("b", { needs: ["x"] }),
      pkg("c", { needs: ["x"] }),
      pkg("x"),
    );
    expect(
      buildTree(g, "a", "needs")!.root.children[1].children[0].repeated,
    ).toBe(false);
  });

  test("cycles terminate", () => {
    const g = build(pkg("a", { needs: ["b"] }), pkg("b", { needs: ["a"] }));
    const t = buildTree(g, "a", "needs")!;
    expect(t.unique).toBe(2);
    expect(t.root.children[0].children[0]).toMatchObject({
      repeated: true,
      children: [],
    });
  });

  test("walks dependents when asked", () => {
    const g = build(
      pkg("a", { needs: ["m"] }),
      pkg("b", { needs: ["m"] }),
      pkg("m"),
    );
    expect(
      buildTree(g, "m", "needed_by")!.root.children.map((c) => c.pkg.id),
    ).toEqual(["a", "b"]);
  });
});

describe("flattenTree", () => {
  const { root } = buildTree(diamond(), "a", "needs")!;
  const ids = (rows: TreeRow[]) =>
    rows.map((r) => `${r.depth}:${r.node.pkg.id}`);

  test("nothing expanded shows only the root", () => {
    expect(ids(flattenTree(root, new Set()))).toEqual(["0:a"]);
  });

  test("one level", () => {
    expect(ids(flattenTree(root, expandKeys(root, 1)))).toEqual([
      "0:a",
      "1:b",
      "1:c",
    ]);
  });

  test("two levels", () => {
    expect(ids(flattenTree(root, expandKeys(root, 2)))).toEqual([
      "0:a",
      "1:b",
      "2:d",
      "1:c",
      "2:d",
    ]);
  });

  test("everything", () => {
    expect(ids(flattenTree(root, expandKeys(root, Infinity)))).toEqual([
      "0:a",
      "1:b",
      "2:d",
      "3:e",
      "1:c",
      "2:d",
    ]);
  });

  test("same package in two places gets two different keys", () => {
    const keys = flattenTree(root, expandKeys(root, Infinity)).map(
      (r) => r.key,
    );
    expect(new Set(keys).size).toBe(keys.length);
  });
});
