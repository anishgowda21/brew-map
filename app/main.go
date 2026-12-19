package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"io/fs"
	"log"
	"net/http"
	"os"
	"path/filepath"
	"time"
)

const appName = "brew-map"

func main() {
	port := flag.Int("port", 8765, "port to listen on")
	port = flag.Int("p", 8765, "port to listen on")
	cacheDir := flag.String("cache-dir", "", "cache folder (default: your OS cache folder)")
	refresh := flag.Bool("refresh", false, "re-read Homebrew at startup even if a cache exists")
	refresh = flag.Bool("r", false, "re-read Homebrew at startup even if a cache exists")
	flag.Parse()

	dir, err := resolveCacheDir(*cacheDir)

	if err != nil {
		log.Fatalf("cache folder: %v", err)
	}

	store := NewStore(filepath.Join(dir, "graph.json"))
	at, err := store.LoadFromDisk()
	if err == nil && !*refresh {
		log.Printf("using cache from %s (%s)", at.Local().Format("2006-01-02 15:04"), ago(at))
	} else {
		if err != nil && !errors.Is(err, fs.ErrNotExist) {
			log.Printf("ignoring cache: %v", err)
		}
		log.Println("reading Homebrew...")
		if _, err := store.Refresh(context.TODO()); err != nil {
			log.Printf("could not read Homebrew: %v", err)
		}
	}

	srv := &http.Server{
		Addr:              fmt.Sprintf("127.0.0.1:%d", *port),
		Handler:           newHandler(store),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      4 * time.Minute,
		IdleTimeout:       60 * time.Second,
		MaxHeaderBytes:    1 << 16,
	}
	log.Printf("listening on http://%s", srv.Addr)
	log.Fatal(srv.ListenAndServe())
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
