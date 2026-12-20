import { describe, expect, test } from "bun:test";
import { filterPackages, matchQuery, type Filters } from "./search";
import type { Pkg } from "./types";

const pkg = (name: string, over: Partial<Pkg> = {}): Pkg => ({
  id: name,
  name,
  type: "formula",
  kind: "leaf",
  on_request: true,
  removable: false,
  needs: [],
  needed_by: [],
  executables: [],
  ...over,
});
const cmds = (...names: string[]) =>
  names.map((n) => ({ name: n, path: `/opt/homebrew/bin/${n}` }));

const base: Filters = {
  query: "",
  status: "all",
  type: "all",
  provides: "all",
  sort: { key: "name", dir: 1 },
};
const run = (nodes: Pkg[], f: Partial<Filters> = {}) =>
  filterPackages(nodes, { ...base, ...f });
const names = (nodes: Pkg[], f: Partial<Filters> = {}) =>
  run(nodes, f).items.map((p) => p.name);

describe("search ranking", () => {
  const nodes = [
    pkg("ghostscript", {
      desc: "Interpreter for PostScript and PDF",
      executables: cmds("gs"),
    }),
    pkg("poppler", { executables: cmds("pdftotext", "pdfsig") }),
    pkg("libpdf"),
    pkg("pdftk"),
    pkg("pdf"),
    pkg("curl"),
  ];

  test("name beats command beats description", () => {
    expect(names(nodes, { query: "pdf" })).toEqual([
      "pdf",
      "pdftk",
      "libpdf",
      "poppler",
      "ghostscript",
    ]);
  });

  test("finds a package by the command it installs", () => {
    expect(run(nodes, { query: "pdfsig" }).matches.get("poppler")).toEqual({
      tier: 3,
      via: "command",
      text: "pdfsig",
    });
  });

  test("is case-insensitive and trims", () => {
    expect(names(nodes, { query: "  PDFSIG " })).toEqual(["poppler"]);
  });

  test("returns nothing when nothing matches", () => {
    expect(matchQuery(pkg("curl"), "zzz")).toBeNull();
  });
});

describe("filters", () => {
  const nodes = [
    pkg("a", { removable: true, kind: "orphan" }),
    pkg("b", { type: "cask", id: "cask:b" }),
    pkg("c", { executables: cmds("c") }),
    pkg("d", { kind: "shared" }),
  ];

  test("removable", () =>
    expect(names(nodes, { status: "removable" })).toEqual(["a"]));
  test("shared", () =>
    expect(names(nodes, { status: "shared" })).toEqual(["d"]));
  test("leaf", () =>
    expect(names(nodes, { status: "leaf" })).toEqual(["b", "c"]));
  test("type", () => expect(names(nodes, { type: "cask" })).toEqual(["b"]));
  test("provides commands", () =>
    expect(names(nodes, { provides: "commands" })).toEqual(["c"]));
});

describe("sorting", () => {
  const nodes = [
    pkg("x", { needed_by: ["1", "2"] }),
    pkg("z", { needed_by: ["1", "2", "3", "4", "5"] }),
    pkg("y", { needed_by: ["1", "2", "3", "4", "5"] }),
  ];

  test("needed_by descending, ties broken by name", () => {
    expect(names(nodes, { sort: { key: "needed_by", dir: -1 } })).toEqual([
      "y",
      "z",
      "x",
    ]);
  });
  test("needed_by ascending", () => {
    expect(names(nodes, { sort: { key: "needed_by", dir: 1 } })).toEqual([
      "x",
      "y",
      "z",
    ]);
  });
  test("name descending", () => {
    expect(names(nodes, { sort: { key: "name", dir: -1 } })).toEqual([
      "z",
      "y",
      "x",
    ]);
  });
});
