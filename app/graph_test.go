package main

import "testing"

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
