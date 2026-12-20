import { describe, expect, test } from "bun:test";
import {
  buildCommandRows,
  filterCommands,
  type CmdFilters,
} from "./commands";
import { pkg } from "./testing";

const exe = (name: string, dir: string) => ({
  name,
  path: `/opt/homebrew/opt/${dir}/bin/${name}`,
});

const nodes = [
  pkg("poppler", {
    executables: [exe("pdftotext", "poppler"), exe("pdfsig", "poppler")],
  }),
  pkg("xpdf", { executables: [exe("pdftotext", "xpdf")] }),
  pkg("git", { executables: [exe("git", "git")] }),
  pkg("lib"),
];

const base: CmdFilters = {
  query: "",
  conflictsOnly: false,
  sort: { key: "name", dir: 1 },
};
const names = (rows: ReturnType<typeof filterCommands>) =>
  rows.map((r) => `${r.name}@${r.pkgName}`);

describe("buildCommandRows", () => {
  const built = buildCommandRows(nodes);

  test("one row per executable", () => {
    expect(built.rows).toHaveLength(4);
    expect(built.packages).toBe(3);
  });

  test("marks names that two packages install", () => {
    const poppler = built.rows.find(
      (r) => r.name === "pdftotext" && r.pkgName === "poppler",
    )!;
    expect(poppler.others).toEqual([{ id: "xpdf", name: "xpdf" }]);
    expect(built.conflictNames).toBe(1);
  });

  test("the same name in bin and sbin of one package is not a clash", () => {
    const one = pkg("one", {
      executables: [
        { name: "tool", path: "/opt/homebrew/opt/one/bin/tool" },
        { name: "tool", path: "/opt/homebrew/opt/one/sbin/tool" },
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
    const f = {
      ...base,
      sort: { key: "package", dir: -1 } as const,
    };
    expect(names(filterCommands(rows, f))[0]).toBe("pdftotext@xpdf");
  });

  test("clashes only", () => {
    expect(
      names(filterCommands(rows, { ...base, conflictsOnly: true })),
    ).toEqual(["pdftotext@poppler", "pdftotext@xpdf"]);
  });

  test("ranks name matches above package and path matches", () => {
    const rs = buildCommandRows([
      pkg("digital", {
        executables: [{ name: "dt", path: "/x/dt" }],
      }),
      pkg("misc", {
        executables: [{ name: "run", path: "/opt/legit/bin/run" }],
      }),
      pkg("a", { executables: [{ name: "xgit", path: "/x/xgit" }] }),
      pkg("b", { executables: [{ name: "gitk", path: "/x/gitk" }] }),
      pkg("c", { executables: [{ name: "git", path: "/x/git" }] }),
    ]).rows;
    expect(
      filterCommands(rs, { ...base, query: " GIT " }).map((r) => r.name),
    ).toEqual(["git", "gitk", "xgit", "dt", "run"]);
  });

  test("returns nothing when nothing matches", () => {
    expect(filterCommands(rows, { ...base, query: "zzz" })).toEqual([]);
  });
});
