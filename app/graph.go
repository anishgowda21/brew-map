package main

import (
	"cmp"
	"context"
	"encoding/json/v2"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"time"
)

const cacheVersion = 6

// CaskBinary is one command a cask links into the prefix.

type Executable struct {
	Name string `json:"name"`
	Path string `json:"path"`
	Type string `json:"type"` // "linked" | "keg_only"
}

type Node struct {
	ID          string       `json:"id"`
	Name        string       `json:"name"`
	Type        string       `json:"type"` // "formula" | "cask"
	Kind        string       `json:"kind"` // "orphan" | "leaf" | "shared"
	Tap         string       `json:"tap,omitzero"`
	Desc        string       `json:"desc,omitzero"`
	Homepage    string       `json:"homepage,omitzero"`
	Version     string       `json:"version,omitzero"`
	InstalledAt int64        `json:"installed_at,omitzero"`
	OnRequest   bool         `json:"on_request"`
	Removable   bool         `json:"removable"`
	HeldBy      []string     `json:"held_by,omitzero"`
	Needs       []string     `json:"needs"`
	NeededBy    []string     `json:"needed_by"`
	Executables []Executable `json:"executables"`
	closure     []string     // full runtime closure; used only by markRemovable
}

type Graph struct {
	Version     int       `json:"version"`
	GeneratedAt time.Time `json:"generated_at"`
	Nodes       []Node    `json:"nodes"`
}

type ref struct {
	cask bool
	name string
}

// splitDeps returns the direct dependencies (to draw as edges) and the whole
// closure (for removability). If any entry has no declared_directly flag (an old
// receipt), every entry counts as direct rather than silently dropping edges.

func directDeps(rds []RuntimeDep) (direct, all []string) {
	flagged := true

	for _, d := range rds {
		all = append(all, d.FullName)
		if d.DeclaredDirectly == nil {
			flagged = false
		} else if *d.DeclaredDirectly {
			direct = append(direct, d.FullName)
		}
	}

	if !flagged {
		return all, all
	}
	return direct, all
}

func activeKeg(f Formulae) *InstalledKeg {
	for i := range f.Installed {
		if f.Installed[i].Version == f.LinkedKeg {
			return &f.Installed[i]
		}
	}
	if n := len(f.Installed); n > 0 {
		return &f.Installed[n-1]
	}

	return nil
}

func loadGraph(ctx context.Context) (Graph, error) {
	prefixOut, err := runBrew(ctx, []string{"--prefix"})
	if err != nil {
		return Graph{}, err
	}

	out, err := runBrew(ctx, []string{"info", "--json=v2", "--installed"})
	if err != nil {
		return Graph{}, err
	}

	var info Info
	if err := json.Unmarshal([]byte(out), &info); err != nil {
		return Graph{}, fmt.Errorf("parse brew output: %w", err)
	}
	return buildGraph(info, strings.TrimSpace(prefixOut)), nil

}

func buildGraph(info Info, prefix string) Graph {
	nodes := make([]*Node, 0, len(info.Formulae)+len(info.Casks))
	pending := map[string][]ref{}
	pendingAll := map[string][]ref{}
	formulaAlias := map[string]string{}
	caskAlias := map[string]string{}
	setDefault := func(m map[string]string, k, v string) {
		if _, ok := m[k]; !ok && k != "" {
			m[k] = v
		}
	}

	for _, f := range info.Formulae {
		id := f.FullName
		if id == "" {
			id = f.Name
		}

		n := &Node{
			ID: id, Name: f.Name, Type: "formula",
			Tap: f.Tap, Desc: f.Desc, Homepage: f.Homepage,
			Executables: formulaExecutables(prefix, f.Name),
		}

		deps := []string{}
		all := []string{}
		if k := activeKeg(f); k != nil {
			n.Version = k.Version
			n.InstalledAt = k.Time
			n.OnRequest = k.InstalledOnRequest
			if len(k.RuntimeDependencies) > 0 {
				deps, all = directDeps(k.RuntimeDependencies)
			}
		}

		if len(deps) == 0 {
			deps = f.Dependencies
		}

		if len(all) == 0 {
			all = deps
		}
		for _, d := range deps {
			pending[id] = append(pending[id], ref{name: d})
		}
		for _, d := range all {
			pendingAll[id] = append(pendingAll[id], ref{name: d})
		}
		nodes = append(nodes, n)
		formulaAlias[id] = id
		setDefault(formulaAlias, f.Name, id)
		for _, a := range f.Aliases {
			setDefault(formulaAlias, a, id)
		}
	}

	for _, c := range info.Casks {
		id := "cask:" + c.Token
		n := &Node{
			ID: id, Name: c.Token, Type: "cask",
			Tap: c.Tap, Desc: c.Desc, Homepage: c.Homepage,
			Version: c.Installed, InstalledAt: c.InstalledTime, OnRequest: true,
		}

		if n.Version == "" {
			n.Version = c.Version
		}

		for _, b := range c.Binaries() {
			src := caskSource(prefix, c.Token, n.Version, b.Source)
			typ := "keg_only"
			if sameTarget(b.Link, src) {
				typ = "linked"
			}
			n.Executables = append(n.Executables, Executable{Name: filepath.Base(b.Link), Path: b.Link, Type: typ})
		}
		for _, d := range c.DependsOn.Formula {
			pending[id] = append(pending[id], ref{name: d})
		}
		for _, d := range c.DependsOn.Cask {
			pending[id] = append(pending[id], ref{cask: true, name: d})
		}
		nodes = append(nodes, n)
		caskAlias[c.Token] = id
		setDefault(caskAlias, c.FullToken, id)
	}

	resolve := func(refs []ref, self string) []string {
		var out []string
		seen := map[string]bool{}
		for _, r := range refs {
			m := formulaAlias
			if r.cask {
				m = caskAlias
			}
			t, ok := m[r.name]
			if !ok || t == self || seen[t] {
				continue
			}
			seen[t] = true
			out = append(out, t)
		}
		return out
	}

	byID := make(map[string]*Node, len(nodes))
	for _, n := range nodes {
		byID[n.ID] = n
	}

	for _, n := range nodes {
		n.Needs = resolve(pending[n.ID], n.ID)
		for _, t := range n.Needs {
			byID[t].NeededBy = append(byID[t].NeededBy, n.ID)
		}
		if n.Type == "cask" {
			n.closure = n.Needs // casks only record direct dependencies
		} else {
			n.closure = resolve(pendingAll[n.ID], n.ID)
		}
	}

	markRemovable(nodes, byID)

	for _, n := range nodes {
		for _, id := range n.closure {
			t := byID[id]
			if t.Type == "formula" && !t.OnRequest && !t.Removable && len(t.NeededBy) == 0 {
				t.HeldBy = append(t.HeldBy, n.ID)
			}
		}
	}

	out := make([]Node, 0, len(nodes))
	for _, n := range nodes {
		slices.Sort(n.Needs)
		slices.Sort(n.NeededBy)
		slices.Sort(n.HeldBy)
		switch {
		case len(n.NeededBy) > 0:
			n.Kind = "shared"
		case n.Type == "formula" && !n.OnRequest && n.Removable:
			n.Kind = "orphan"
		case n.Type == "formula" && !n.OnRequest:
			n.Kind = "shared" // kept by other packages' install records
		default:
			n.Kind = "leaf"
		}
		out = append(out, *n)
	}

	slices.SortFunc(out, func(a, b Node) int {
		return cmp.Or(cmp.Compare(a.Type, b.Type), cmp.Compare(a.Name, b.Name))
	})
	return Graph{Version: cacheVersion, GeneratedAt: time.Now().UTC(), Nodes: out}
}

// sameTarget reports whether link resolves to the same real file as source.
func sameTarget(link, source string) bool {
	got, err := filepath.EvalSymlinks(link)
	if err != nil {
		return false
	}
	want, err := filepath.EvalSymlinks(source)
	return err == nil && got == want
}

func isLinked(prefix, sub, exe, kegPath string) bool {
	return sameTarget(filepath.Join(prefix, sub, exe), kegPath)
}

func formulaExecutables(prefix, name string) []Executable {
	var out []Executable
	for _, sub := range []string{"bin", "sbin"} {
		dir := filepath.Join(prefix, "opt", name, sub)
		entries, err := os.ReadDir(dir)
		if err != nil {
			continue
		}

		for _, e := range entries {
			p := filepath.Join(dir, e.Name())
			st, err := os.Stat(p)
			if err != nil || st.IsDir() || st.Mode()&0o111 == 0 {
				continue
			}

			//check if exe is symlinked to <prefix>/bin/<exe>
			if isLinked(prefix, sub, e.Name(), p) {
				out = append(out, Executable{Name: e.Name(), Path: p, Type: "linked"})
				continue
			}

			out = append(out, Executable{Name: e.Name(), Path: p, Type: "keg_only"})
		}
	}

	slices.SortFunc(out, func(a, b Executable) int { return cmp.Compare(a.Name, b.Name) })
	return out
}

func markRemovable(nodes []*Node, byID map[string]*Node) {
	visited := map[string]bool{}
	var stack []string

	for _, n := range nodes {
		if n.Type == "cask" || n.OnRequest {
			stack = append(stack, n.ID)
		}
	}

	for len(stack) > 0 {
		id := stack[len(stack)-1]
		stack = stack[:len(stack)-1]
		if visited[id] {
			continue
		}
		visited[id] = true
		stack = append(stack, byID[id].closure...)
	}

	for _, n := range nodes {
		n.Removable = n.Type == "formula" && !visited[n.ID]
	}
}
