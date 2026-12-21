package main

import (
	"brew-map/app/web"
	"context"
	"encoding/json/v2"
	"log"
	"net"
	"net/http"
	"strings"
)

const csp = "default-src 'none'; " +
	"script-src 'self'; " +
	"style-src 'self'; " +
	"font-src 'self'; " +
	"img-src 'self' data:; " +
	"connect-src 'self'; " +
	"base-uri 'none'; " +
	"form-action 'none'; " +
	"frame-ancestors 'none'"

func newHandler(store *Store) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/graph", func(w http.ResponseWriter, r *http.Request) {
		data, _, ok := store.Get()
		if !ok {
			var err error
			if data, err = store.Refresh(context.Background()); err != nil {
				writeError(w, err)
				return
			}
		}
		writeRaw(w, http.StatusOK, data)
	})

	mux.HandleFunc("POST /api/refresh", func(w http.ResponseWriter, r *http.Request) {
		data, err := store.Refresh(context.Background())
		if err != nil {
			writeError(w, err)
			return
		}
		writeRaw(w, http.StatusOK, data)
	})
	mux.Handle("/", web.Handler())
	cop := http.NewCrossOriginProtection()
	return secure(cop.Handler(mux))
}

func writeRaw(w http.ResponseWriter, status int, body []byte) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	w.Write(body)
}

func writeError(w http.ResponseWriter, err error) {
	log.Printf("request failed: %v", err)
	body, _ := json.Marshal(map[string]string{"error": err.Error()})
	writeRaw(w, http.StatusInternalServerError, body)
}

func secure(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if !hostAllowed(r.Host) {
			http.Error(w, "forbidden host", http.StatusForbidden)
			return
		}
		h := w.Header()
		h.Set("Content-Security-Policy", csp)
		h.Set("X-Content-Type-Options", "nosniff")
		h.Set("Referrer-Policy", "no-referrer")
		h.Set("Cross-Origin-Opener-Policy", "same-origin")
		h.Set("Cross-Origin-Resource-Policy", "same-origin")
		h.Set("Cache-Control", "no-store")
		next.ServeHTTP(w, r)
	})
}

func hostAllowed(hostport string) bool {
	host, _, err := net.SplitHostPort(hostport)
	if err != nil {
		host = hostport
	}
	switch strings.ToLower(host) {
	case "localhost", "127.0.0.1", "::1", "[::1]":
		return true
	}
	return false
}
