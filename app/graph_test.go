package main

import (
	"encoding/json/jsontext"
	"os"
	"path/filepath"
	"slices"
	"testing"
)

// formula builds a minimal installed formula with the given runtime dependencies.
func formula(name string, onRequest bool, deps ...string) Formulae {
	rds := make([]RuntimeDep, 0, len(deps))
	for _, d := range deps {
		rds = append(rds, RuntimeDep{FullName: d})
	}
	return Formulae{
		Name:      name,
		FullName:  name,
		LinkedKeg: "1.0",
		Installed: []InstalledKeg{{
			Version:             "1.0",
			InstalledOnRequest:  onRequest,
			RuntimeDependencies: rds,
		}},
	}
}

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

func fakeKeg(t *testing.T, prefix, name, sub, exe string) {
	t.Helper()
	dir := filepath.Join(prefix, "Cellar", name, "1.0", sub)
	must(t, os.MkdirAll(dir, 0o755))
	must(t, os.WriteFile(filepath.Join(dir, exe), []byte("#!/bin/sh\n"), 0o755))
	must(t, os.MkdirAll(filepath.Join(prefix, "opt"), 0o755))
	opt := filepath.Join(prefix, "opt", name)
	if _, err := os.Lstat(opt); err != nil {
		must(t, os.Symlink(filepath.Join(prefix, "Cellar", name, "1.0"), opt))
	}
}

func link(t *testing.T, prefix, name, sub, exe string) {
	t.Helper()
	must(t, os.MkdirAll(filepath.Join(prefix, sub), 0o755))
	target := filepath.Join(prefix, "Cellar", name, "1.0", sub, exe)
	must(t, os.Symlink(target, filepath.Join(prefix, sub, exe)))
}

func execType(t *testing.T, exes []Executable, name string) string {
	t.Helper()
	for _, e := range exes {
		if e.Name == name {
			return e.Type
		}
	}
	t.Fatalf("executable %q not found in %v", name, exes)
	return ""
}

func TestRemovable(t *testing.T) {
	info := Info{
		Formulae: []Formulae{
			// Kept: a was installed on purpose, and it pulls in b, which pulls in c.
			formula("a", true, "b"),
			formula("b", false, "c"),
			formula("c", false),

			// Plain orphan: not on request, nothing needs it.
			formula("d", false),

			// Chain: e is an orphan, f is needed only by e.
			formula("e", false, "f"),
			formula("f", false),

			// Cycle: g and h need each other, and no root reaches either one.
			formula("g", false, "h"),
			formula("h", false, "g"),

			// Kept because a cask needs it.
			formula("x", false),
		},
		Casks: []Cask{
			{Token: "app", DependsOn: CaskDeps{Formula: []string{"x"}}},
		},
	}

	g := buildGraph(info, t.TempDir()) // empty prefix: no executables are found, which is fine

	nodes := map[string]Node{}
	for _, n := range g.Nodes {
		nodes[n.ID] = n
	}

	want := map[string]bool{
		"a": false, "b": false, "c": false,
		"d": true,
		"e": true, "f": true,
		"g": true, "h": true,
		"x":        false,
		"cask:app": false,
	}
	for id, w := range want {
		n, ok := nodes[id]
		if !ok {
			t.Errorf("node %q is missing from the graph", id)
			continue
		}
		if n.Removable != w {
			t.Errorf("%s: Removable = %v, want %v", id, n.Removable, w)
		}
	}

	// The one-level label still misses the chain, which is why Removable exists.
	if nodes["f"].Kind != "shared" {
		t.Errorf("f: Kind = %q, want shared", nodes["f"].Kind)
	}
}

func TestDependencyFallback(t *testing.T) {
	p := formula("p", true)        // old install: no runtime_dependencies recorded
	p.Dependencies = []string{"q"} // but it declares q
	info := Info{Formulae: []Formulae{p, formula("q", false)}}

	g := buildGraph(info, t.TempDir())
	for _, n := range g.Nodes {
		if n.ID == "q" && n.Removable {
			t.Error("q must not be removable: p still declares it")
		}
	}
}

func TestFormulaExecutablesLinkState(t *testing.T) {
	prefix := t.TempDir()

	// "alpha" and "beta" both ship `foo`, but only alpha is linked.
	fakeKeg(t, prefix, "alpha", "bin", "foo")
	link(t, prefix, "alpha", "bin", "foo")
	fakeKeg(t, prefix, "beta", "bin", "foo")

	// A dangling link must not count as linked.
	fakeKeg(t, prefix, "zeta", "bin", "zed")
	must(t, os.Symlink(filepath.Join(prefix, "gone"), filepath.Join(prefix, "bin", "zed")))

	// "gamma" is wholly unlinked (keg-only style).
	fakeKeg(t, prefix, "gamma", "bin", "gamma-tool")

	// "delta" ships an sbin command that is linked into <prefix>/sbin.
	fakeKeg(t, prefix, "delta", "sbin", "delta-d")
	link(t, prefix, "delta", "sbin", "delta-d")

	// A plain file that is not a symlink must not count as linked.
	fakeKeg(t, prefix, "epsilon", "bin", "eps")
	must(t, os.WriteFile(filepath.Join(prefix, "bin", "eps"), []byte("x"), 0o755))

	cases := []struct {
		pkg, exe, want string
	}{
		{"alpha", "foo", "linked"},
		{"beta", "foo", "keg_only"}, // same name, but alpha owns the link
		{"gamma", "gamma-tool", "keg_only"},
		{"delta", "delta-d", "linked"}, // checks sbin, not bin
		{"epsilon", "eps", "keg_only"}, // foreign plain file
		{"zeta", "zed", "keg_only"},
	}
	for _, c := range cases {
		t.Run(c.pkg+"/"+c.exe, func(t *testing.T) {
			got := execType(t, formulaExecutables(prefix, c.pkg), c.exe)
			if got != c.want {
				t.Errorf("%s/%s: got %q, want %q", c.pkg, c.exe, got, c.want)
			}
		})
	}
}

func TestCaskBinaries(t *testing.T) {
	c := Cask{Artifacts: []map[string]jsontext.Value{
		{"binary": jsontext.Value(`["/room/adb"]`), "target": jsontext.Value(`"/bin/adb"`)},
		{"zap": jsontext.Value(`[]`)},
	}}
	got := c.Binaries()
	if len(got) != 1 || got[0].Source != "/room/adb" || got[0].Link != "/bin/adb" {
		t.Errorf("got %+v", got)
	}
}

func TestCaskSource(t *testing.T) {
	cases := []struct{ source, want string }{
		{"/opt/homebrew/Caskroom/android-platform-tools/37.0.3/platform-tools/adb",
			"/opt/homebrew/Caskroom/android-platform-tools/37.0.3/platform-tools/adb"},
		{"mitmproxy.app/Contents/MacOS/mitmdump",
			"/opt/homebrew/Caskroom/mitmproxy/12.0/mitmproxy.app/Contents/MacOS/mitmdump"},
		{"/usr/local/share/dotnet/dotnet", "/usr/local/share/dotnet/dotnet"},
	}
	for _, c := range cases {
		got := caskSource("/opt/homebrew", "mitmproxy", "12.0", c.source)
		if got != c.want {
			t.Errorf("caskSource(%q) = %q, want %q", c.source, got, c.want)
		}
	}
}

func TestDirectDependencies(t *testing.T) {
	yes, no := true, false

	// m declares a directly; b is only inherited through a.
	m := formula("m", true, "a", "b")
	m.Installed[0].RuntimeDependencies[0].DeclaredDirectly = &yes
	m.Installed[0].RuntimeDependencies[1].DeclaredDirectly = &no
	a := formula("a", false, "b")
	a.Installed[0].RuntimeDependencies[0].DeclaredDirectly = &yes
	b := formula("b", false)

	// o has an old receipt with no flags, so every entry must be kept.
	o := formula("o", true, "p", "q")
	p, q := formula("p", false), formula("q", false)

	g := buildGraph(Info{Formulae: []Formulae{m, a, b, o, p, q}}, t.TempDir())
	nodes := map[string]Node{}
	for _, n := range g.Nodes {
		nodes[n.ID] = n
	}

	if got := nodes["m"].Needs; !slices.Equal(got, []string{"a"}) {
		t.Errorf("m.Needs = %v, want [a]", got)
	}
	if got := nodes["o"].Needs; !slices.Equal(got, []string{"p", "q"}) {
		t.Errorf("o.Needs = %v, want [p q]", got)
	}
	if nodes["b"].Removable {
		t.Error("b must stay reachable through a")
	}
}

func TestRemovableUsesFullClosure(t *testing.T) {
	yes, no := true, false

	// r's receipt still lists j as inherited, but d (upgraded) no longer
	// declares it, so no package declares j directly.
	r := formula("r", true, "d", "j")
	r.Installed[0].RuntimeDependencies[0].DeclaredDirectly = &yes
	r.Installed[0].RuntimeDependencies[1].DeclaredDirectly = &no
	d := formula("d", false)
	j := formula("j", false)

	g := buildGraph(Info{Formulae: []Formulae{r, d, j}}, t.TempDir())
	nodes := map[string]Node{}
	for _, n := range g.Nodes {
		nodes[n.ID] = n
	}

	if nodes["j"].Kind != "shared" {
		t.Error("j is still in r's closure, so it is a shared kind")
	}
	if nodes["j"].Removable {
		t.Error("j is still in r's closure, so brew keeps it")
	}
	if len(nodes["j"].NeededBy) != 0 {
		t.Errorf("needed_by should list direct dependents only, got %v", nodes["j"].NeededBy)
	}
	if !slices.Equal(nodes["j"].HeldBy, []string{"r"}) {
		t.Errorf("j.HeldBy = %v, want [r]", nodes["j"].HeldBy)
	}
}
