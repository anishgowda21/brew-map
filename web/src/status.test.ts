import { describe, expect, test } from "bun:test";
import { describeStatus } from "./status";
import { build, pkg } from "./testing";

describe("describeStatus", () => {
  test("a plain orphan", () => {
    const g = build(pkg("o", { removable: true, kind: "orphan" }));
    const s = describeStatus(g.get("o")!, g);
    expect(s.tone).toBe("removable");
    expect(s.because).toBeUndefined();
  });

  test("removable only because its dependents are removable too", () => {
    const g = build(
      pkg("e", { removable: true, kind: "orphan", needs: ["f"] }),
      pkg("f", { removable: true, kind: "shared" }),
    );
    const s = describeStatus(g.get("f")!, g);
    expect(s.tone).toBe("removable");
    expect(s.because).toEqual(["e"]);
  });

  test("shared and leaf", () => {
    const g = build(
      pkg("app", { on_request: true, needs: ["lib"] }),
      pkg("lib", { kind: "shared" }),
      pkg("tool", { on_request: true }),
      pkg("cask:c", { type: "cask" }),
    );
    expect(describeStatus(g.get("lib")!, g).text).toBe(
      "1 installed package needs it.",
    );
    expect(describeStatus(g.get("tool")!, g).text).toBe(
      "Installed by you. Nothing else needs it.",
    );
    expect(describeStatus(g.get("cask:c")!, g).text).toBe(
      "Installed cask. Nothing depends on it.",
    );
  });

  test("a dependency kept only by install records", () => {
    const g = build(pkg("kept", { kind: "shared" }));
    const s = describeStatus(g.get("kept")!, g);
    expect(s.tone).toBe("shared");
    expect(s.text).toContain("install records");
  });
});
