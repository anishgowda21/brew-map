package main

import (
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
	var port int
	var refresh bool
	flag.IntVar(&port, "port", 8765, "port to listen on")
	flag.IntVar(&port, "p", 8765, "port to listen on")
	cacheDir := flag.String("cache-dir", "", "cache folder (default: your OS cache folder)")
	flag.BoolVar(&refresh, "refresh", false, "re-read Homebrew at startup even if a cache exists")
	flag.BoolVar(&refresh, "r", false, "re-read Homebrew at startup even if a cache exists")
	flag.Parse()

	dir, err := resolveCacheDir(*cacheDir)

	if err != nil {
		log.Fatalf("cache folder: %v", err)
	}

	store := NewStore(filepath.Join(dir, "graph.json"))
	if refresh {
		log.Println("--refresh: ignoring the saved cache; Homebrew will be read on the first request")
	} else if at, err := store.LoadFromDisk(); err == nil {
		log.Printf("using cache from %s (%s)", at.Local().Format("2006-01-02 15:04"), ago(at))
	} else {
		if !errors.Is(err, fs.ErrNotExist) {
			log.Printf("ignoring cache: %v", err)
		}
		log.Println("no usable cache; Homebrew will be read on the first request")
	}

	srv := &http.Server{
		Addr:              fmt.Sprintf("127.0.0.1:%d", port),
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
