package main

import (
	"bytes"
	"context"
	"encoding/json/jsontext"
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

func findBrew() (string, error) {
	found, _ := exec.LookPath("brew")
	if found != "" {
		return found, nil
	}

	var candidates = [3]string{"/opt/homebrew/bin/brew", "/usr/local/bin/brew", "/home/linuxbrew/.linuxbrew/bin/brew"}

	for _, candidate := range candidates {
		info, _ := os.Stat(candidate)
		if info.Mode().Perm()&0111 == 1 {
			return candidate, nil
		}
	}
	return "", errors.New("could not find the `brew` executable on PATH.")
}

func runBrew(ctx context.Context, args []string) (string, error) {
	ctx, cancel := context.WithTimeout(ctx, 3*time.Minute)
	defer cancel()
	brew, err := findBrew()
	if err != nil {
		return "", err
	}
	cmd := exec.CommandContext(ctx, brew, args...)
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
			return "", fmt.Errorf("%s %s timed out", brew, strings.Join(args, " "))
		}
		return "", fmt.Errorf("%s %s failed: %w: %s", brew,
			strings.Join(args, " "), err, strings.TrimSpace(stderr.String()))
	}
	return stdout.String(), nil
}
