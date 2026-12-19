package main

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"os"
	"os/exec"
	"strings"
	"time"
)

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
