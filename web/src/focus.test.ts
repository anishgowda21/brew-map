import { describe, expect, test } from "bun:test";
import { focusSubgraph, positions, type FocusGraph } from "./focus";
import { build, pkg } from "./testing";

// b -> a -> m -> x -> y
const chain = () =>
  build(
    pkg("b", { needs: ["a"] }),
    pkg("a", { needs: ["m"] }),
    pkg("m", { needs: ["x"] }),
    pkg("x", { needs: ["y"] }),
    pkg("y"),
  );

const ids = (g: FocusGraph) => g.nodes.map((p) => p.id).sort();
const edgeIds = (g: FocusGraph) => g.edges.map((e) => e.id).sort();

describe("focusSubgraph", () => {
  test("unknown package gives null", () => {
    expect(focusSubgraph(chain(), "nope", false)).toBeNull();
  });

  test("direct mode shows one step each way", () => {
    const g = focusSubgraph(chain(), "m", false)!;
    expect(ids(g)).toEqual(["a", "m", "x"]);
    expect(edgeIds(g)).toEqual(["a>m", "m>x"]);
  });

  test("full chain follows every step", () => {
    const g = focusSubgraph(chain(), "m", true)!;
    expect(ids(g)).toEqual(["a", "b", "m", "x", "y"]);
    expect(edgeIds(g)).toEqual(["a>m", "b>a", "m>x", "x>y"]);
  });

  test("edges are tagged by side", () => {
    const g = focusSubgraph(chain(), "m", false)!;
    expect(g.edges.find((e) => e.id === "a>m")!.kind).toBe("up");
    expect(g.edges.find((e) => e.id === "m>x")!.kind).toBe("down");
  });

  test("only shortest-route edges are drawn", () => {
    const g = build(
      pkg("m", { needs: ["x", "y"] }),
      pkg("x", { needs: ["y"] }),
      pkg("y"),
    );
    expect(edgeIds(focusSubgraph(g, "m", true)!)).toEqual(["m>x", "m>y"]);
  });

  test("a dependency cycle appears once", () => {
    const g = build(pkg("a", { needs: ["b"] }), pkg("b", { needs: ["a"] }));
    expect(ids(focusSubgraph(g, "a", false)!)).toEqual(["a", "b"]);
  });

  test("a package with no links is just itself", () => {
    const g = focusSubgraph(build(pkg("solo")), "solo", true)!;
    expect(ids(g)).toEqual(["solo"]);
    expect(g.edges).toEqual([]);
  });

  test("large fan-ins are not truncated", () => {
    const dependents = Array.from({ length: 150 }, (_, i) =>
      pkg(`d${i}`, { needs: ["m"] }),
    );
    expect(
      focusSubgraph(build(pkg("m"), ...dependents), "m", false)!.nodes,
    ).toHaveLength(151);
  });
});

describe("positions", () => {
  test("dependents sit left, dependencies right", () => {
    const g = focusSubgraph(chain(), "m", true)!;
    const pos = positions(g);
    const x = (id: string) => pos.get(id)!.x;
    expect(x("b")).toBeLessThan(x("a"));
    expect(x("a")).toBeLessThan(x("m"));
    expect(x("m")).toBeLessThan(x("x"));
    expect(x("x")).toBeLessThan(x("y"));
  });

  test("every node gets a position", () => {
    const g = focusSubgraph(chain(), "m", true)!;
    expect(positions(g).size).toBe(g.nodes.length);
  });
});
