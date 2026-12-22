package main

import (
	"errors"
	"flag"
	"testing"
)

func TestParseFlags(t *testing.T) {
	cases := []struct {
		name    string
		args    []string
		want    config
		wantErr bool
	}{
		{"defaults", nil, config{port: 8765}, false},
		{"short flags", []string{"-p", "9000", "-r"}, config{port: 9000, refresh: true}, false},
		{"long flags", []string{"--port=9001", "--refresh", "--cache-dir", "/tmp/x"},
			config{port: 9001, refresh: true, cacheDir: "/tmp/x"}, false},
		{"free port", []string{"-p", "0"}, config{port: 0}, false},
		{"port too big", []string{"-p", "70000"}, config{}, true},
		{"unknown flag", []string{"--nope"}, config{}, true},
		{"stray argument", []string{"extra"}, config{}, true},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			got, err := parseFlags(c.args)
			if (err != nil) != c.wantErr {
				t.Fatalf("err = %v, wantErr %v", err, c.wantErr)
			}
			if !c.wantErr && got != c.want {
				t.Errorf("got %+v, want %+v", got, c.want)
			}
		})
	}
}

func TestParseFlagsHelp(t *testing.T) {
	for _, a := range []string{"-h", "--help"} {
		if _, err := parseFlags([]string{a}); !errors.Is(err, flag.ErrHelp) {
			t.Errorf("%s: err = %v, want flag.ErrHelp", a, err)
		}
	}
}
