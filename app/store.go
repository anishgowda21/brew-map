package main

import (
	"context"
	"encoding/json/v2"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"sync"
	"time"
)

type Store struct {
	mu   sync.Mutex // held for reads, writes and refreshes
	path string
	data []byte
	at   time.Time
}

func NewStore(path string) *Store { return &Store{path: path} }

func (s *Store) Get() ([]byte, time.Time, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	return s.data, s.at, s.data != nil
}

func (s *Store) LoadFromDisk() (time.Time, error) {
	data, err := os.ReadFile(s.path)
	if err != nil {
		return time.Time{}, err
	}
	var h struct { // only the header; unknown fields are ignored
		Version     int       `json:"version"`
		GeneratedAt time.Time `json:"generated_at"`
	}
	if err := json.Unmarshal(data, &h); err != nil {
		return time.Time{}, fmt.Errorf("unreadable cache: %w", err)
	}
	if h.Version != cacheVersion {
		return time.Time{}, fmt.Errorf("cache is version %d, expected %d", h.Version, cacheVersion)
	}
	s.data, s.at = data, h.GeneratedAt
	return h.GeneratedAt, nil
}

func (s *Store) Refresh(ctx context.Context) ([]byte, error) {
	s.mu.Lock()
	defer s.mu.Unlock()

	graph, err := loadGraph(ctx)
	if err != nil {
		return nil, err
	}
	body, err := json.Marshal(graph)
	if err != nil {
		return nil, fmt.Errorf("encode graph: %w", err)
	}
	if err := writeFileAtomic(s.path, body); err != nil {
		log.Printf("could not save cache: %v", err)
	}
	s.data, s.at = body, graph.GeneratedAt
	return body, nil
}

func writeFileAtomic(path string, data []byte) error {
	dir := filepath.Dir(path)
	if err := os.MkdirAll(dir, 0o700); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(dir, "graph-*.tmp")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name())
	if _, err := tmp.Write(data); err != nil {
		tmp.Close()
		return err
	}
	if err := tmp.Sync(); err != nil {
		tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	return os.Rename(tmp.Name(), path)
}
