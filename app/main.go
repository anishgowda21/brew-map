package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io/fs"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"syscall"
	"time"
)

const appName = "brew-map"

func main() {
	cfg, err := parseFlags(os.Args[1:])
	switch {
	case errors.Is(err, flag.ErrHelp):
		fmt.Print(usage())
		return
	case err != nil:
		fmt.Fprintf(os.Stderr, "%s: %v\nTry '%s --help'.\n", appName, err, appName)
		os.Exit(2)
	}

	if cfg.showVersion {
		fmt.Println(appName, versionString())
		return
	}
	if err := run(cfg); err != nil {
		log.Fatal(err)
	}
}

func run(cfg config) error {
	dir, err := resolveCacheDir(cfg.cacheDir)
	if err != nil {
		return fmt.Errorf("cache folder: %w", err)
	}
	store := NewStore(filepath.Join(dir, "graph.json"))
	loadCache(store, cfg.refresh)

	// Bind first, so a busy port fails right away and port 0 reports the real one.
	ln, err := net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", cfg.port))
	if err != nil {
		return fmt.Errorf("cannot listen on port %d: %w (try -p 0 for a free port)", cfg.port, err)
	}

	srv := &http.Server{
		Handler:           newHandler(store),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      4 * time.Minute,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    1 << 16,
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	errc := make(chan error, 1)
	go func() { errc <- srv.Serve(ln) }()
	log.Printf("%s %s listening on http://%s", appName, versionString(), ln.Addr())

	select {
	case err := <-errc:
		return err // the server failed on its own
	case <-ctx.Done():
	}
	stop() // restore default handling, so a second Ctrl-C kills the process at once

	log.Println("shutting down...")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		srv.Close()
		return fmt.Errorf("shutdown did not finish in time, closed anyway: %w", err)
	}
	return nil
}

func loadCache(store *Store, refresh bool) {
	if refresh {
		log.Println("--refresh: ignoring the saved cache; Homebrew will be read on the first request")
		return
	}
	at, err := store.LoadFromDisk()
	if err == nil {
		log.Printf("using cache from %s (%s)", at.Local().Format("2006-01-02 15:04"), ago(at))
		return
	}
	if !errors.Is(err, fs.ErrNotExist) {
		log.Printf("ignoring cache: %v", err)
	}
	log.Println("no usable cache; Homebrew will be read on the first request")
}

func resolveCacheDir(flagValue string) (string, error) {
	if flagValue != "" {
		return flagValue, nil
	}
	base, err := os.UserCacheDir()
	if err != nil {
		return "", err
	}
	return filepath.Join(base, appName), nil
}

func ago(t time.Time) string {
	d := time.Since(t)
	switch {
	case d < time.Minute:
		return "just now"
	case d < time.Hour:
		return fmt.Sprintf("%d min ago", int(d.Minutes()))
	case d < 48*time.Hour:
		return fmt.Sprintf("%d h ago", int(d.Hours()))
	default:
		return fmt.Sprintf("%d days ago", int(d.Hours()/24))
	}
}
