package main

import (
	"bytes"
	"context"
	"encoding/json/jsontext"
	"encoding/json/v2"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"strings"
	"time"
)

type Info struct {
	Formulae []Formulae `json:"formulae"`
	Casks    []Cask     `json:"casks"`
}

type Formulae struct {
	Name         string         `json:"name"`
	FullName     string         `json:"full_name"`
	Tap          string         `json:"tap"`
	Aliases      []string       `json:"aliases"`
	Desc         string         `json:"desc"`
	Homepage     string         `json:"homepage"`
	Dependencies []string       `json:"dependencies"`
	LinkedKeg    string         `json:"linked_keg"`
	Installed    []InstalledKeg `json:"installed"`
}

type InstalledKeg struct {
	Version               string       `json:"version"`
	Time                  int64        `json:"time"`
	InstalledOnRequest    bool         `json:"installed_on_request"`
	InstalledAsDependency bool         `json:"installed_as_dependency"`
	RuntimeDependencies   []RuntimeDep `json:"runtime_dependencies"`
}

type RuntimeDep struct {
	FullName         string `json:"full_name"`
	Version          string `json:"version"`
	DeclaredDirectly bool   `json:"declared_directly"`
}

type Cask struct {
	Token         string                      `json:"token"`
	FullToken     string                      `json:"full_token"`
	Tap           string                      `json:"tap"`
	Name          []string                    `json:"name"`
	Desc          string                      `json:"desc"`
	Homepage      string                      `json:"homepage"`
	Version       string                      `json:"version"`
	Installed     string                      `json:"installed"`
	InstalledTime int64                       `json:"installed_time"`
	DependsOn     CaskDeps                    `json:"depends_on"`
	Artifacts     []map[string]jsontext.Value `json:"artifacts"`
}

type CaskDeps struct {
	Formula []string `json:"formula"`
	Cask    []string `json:"cask"`
}

func (c Cask) Commands() []string {
	cmds := []string{}
	for _, a := range c.Artifacts {
		_, isBinary := a["binary"]
		raw, hasTarget := a["target"]
		if !isBinary || !hasTarget {
			continue
		}
		var path string
		if json.Unmarshal(raw, &path) == nil {
			cmds = append(cmds, path)
		}
	}
	return cmds
}

func findBrew() (string, error) {
	if p, err := exec.LookPath("brew"); err == nil {
		return p, nil
	}

	candidates := []string{
		"/opt/homebrew/bin/brew",
		"/usr/local/bin/brew",
		"/home/linuxbrew/.linuxbrew/bin/brew",
	}
	for _, c := range candidates {
		info, err := os.Stat(c)
		if err == nil && info.Mode().IsRegular() && info.Mode().Perm()&0o111 != 0 {
			return c, nil
		}
	}
	return "", errors.New("could not find the brew executable on PATH or in the usual locations")
}

func runBrew(ctx context.Context, args []string) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, 3*time.Minute)
	defer cancel()
	brewPath, err := findBrew()
	if err != nil {
		return "", err
	}
	cmd := exec.CommandContext(ctx, brewPath, args...)
	cmd.Env = append(
		os.Environ(),
		"HOMEBREW_NO_AUTO_UPDATE=1",
		"HOMEBREW_NO_ANALYTICS=1",
		"HOMEBREW_NO_ENV_HINTS=1",
	)
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr

	if err := cmd.Run(); err != nil {
		if errors.Is(ctx.Err(), context.DeadlineExceeded) {
			return "", fmt.Errorf("%s %s timed out", brewPath, strings.Join(args, " "))
		}
		return "", fmt.Errorf("%s %s failed: %w: %s", brewPath,
			strings.Join(args, " "), err, strings.TrimSpace(stderr.String()))
	}
	return stdout.String(), nil
}
