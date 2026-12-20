import { describe, expect, test } from "bun:test";
import { buildCommandRows, filterCommands, type CmdFilters } from "./commands";
import { exe, pkg } from "./testing";

const nodes = [
  pkg("poppler", {
    executables: [exe("pdftotext", "poppler"), exe("pdfsig", "poppler")],
  }),
  pkg("xpdf", { executables: [exe("pdftotext", "xpdf", "keg_only")] }),
  pkg("git", { executables: [exe("git")] }),
  pkg("lib"),
];

const base: CmdFilters = {
  query: "",
  conflictsOnly: false,
  unlinkedOnly: false,
  sort: { key: "name", dir: 1 },
};
const names = (rows: ReturnType<typeof filterCommands>) =>
  rows.map((r) => `${r.name}@${r.pkgName}`);

describe("buildCommandRows", () => {
  const built = buildCommandRows(nodes);
  const row = (name: string, pkgName: string) =>
    built.rows.find((r) => r.name === name && r.pkgName === pkgName)!;

  test("one row per executable", () => {
    expect(built.rows).toHaveLength(4);
    expect(built.packages).toBe(3);
  });

  test("marks names that two packages install, and which copy is linked", () => {
    expect(row("pdftotext", "poppler").others).toEqual([
      { id: "xpdf", name: "xpdf", linked: false },
    ]);
    expect(row("pdftotext", "xpdf").others).toEqual([
      { id: "poppler", name: "poppler", linked: true },
    ]);
    expect(built.conflictNames).toBe(1);
  });

  test("counts commands that are not on the PATH", () => {
    expect(row("pdftotext", "xpdf").linked).toBe(false);
    expect(row("git", "git").linked).toBe(true);
    expect(built.unlinked).toBe(1);
  });

  test("the same name in bin and sbin of one package is not a clash", () => {
    const one = pkg("one", {
      executables: [
        exe("tool", "one"),
        { ...exe("tool", "one"), path: "/opt/homebrew/opt/one/sbin/tool" },
      ],
    });
    const b = buildCommandRows([one]);
    expect(b.conflictNames).toBe(0);
    expect(b.rows.every((r) => r.others.length === 0)).toBe(true);
  });
});

describe("filterCommands", () => {
  const { rows } = buildCommandRows(nodes);

  test("sorts by name, then package", () => {
    expect(names(filterCommands(rows, base))).toEqual([
      "git@git",
      "pdfsig@poppler",
      "pdftotext@poppler",
      "pdftotext@xpdf",
    ]);
  });

  test("sorts by package, descending", () => {
    const f = { ...base, sort: { key: "package", dir: -1 } as const };
    expect(names(filterCommands(rows, f))[0]).toBe("pdftotext@xpdf");
  });

  test("clashes only", () => {
    expect(
      names(filterCommands(rows, { ...base, conflictsOnly: true })),
    ).toEqual(["pdftotext@poppler", "pdftotext@xpdf"]);
  });

  test("not on the PATH only", () => {
    expect(
      names(filterCommands(rows, { ...base, unlinkedOnly: true })),
    ).toEqual(["pdftotext@xpdf"]);
  });

  test("ranks name matches above package and path matches", () => {
    const rs = buildCommandRows([
      pkg("digital", { executables: [{ ...exe("dt"), path: "/x/dt" }] }), // package name contains "git"
      pkg("misc", {
        executables: [{ ...exe("run"), path: "/opt/legit/bin/run" }],
      }), // path contains "git"
      pkg("a", { executables: [exe("xgit")] }), // name contains
      pkg("b", { executables: [exe("gitk")] }), // name starts with
      pkg("c", { executables: [exe("git")] }), // exact
    ]).rows;
    expect(
      filterCommands(rs, { ...base, query: " GIT " }).map((r) => r.name),
    ).toEqual(["git", "gitk", "xgit", "dt", "run"]);
  });

  test("returns nothing when nothing matches", () => {
    expect(filterCommands(rows, { ...base, query: "zzz" })).toEqual([]);
  });
});
