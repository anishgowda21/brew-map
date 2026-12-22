package main

import (
	"flag"
	"fmt"
	"io"
	"runtime/debug"
)

var version = ""

type config struct {
	port        int
	cacheDir    string
	refresh     bool
	showVersion bool
}

// parseFlags never prints or exits: flag.ErrHelp means -h/--help was used,
// any other error is a usage mistake for main to report.
func parseFlags(args []string) (config, error) {
	var c config
	set := flag.NewFlagSet(appName, flag.ContinueOnError)
	set.SetOutput(io.Discard)
	set.Usage = func() {}

	set.IntVar(&c.port, "port", 8765, "")
	set.IntVar(&c.port, "p", 8765, "")
	set.StringVar(&c.cacheDir, "cache-dir", "", "")
	set.BoolVar(&c.refresh, "refresh", false, "")
	set.BoolVar(&c.refresh, "r", false, "")
	set.BoolVar(&c.showVersion, "version", false, "")
	set.BoolVar(&c.showVersion, "v", false, "")

	if err := set.Parse(args); err != nil {
		return c, err
	}
	if set.NArg() > 0 {
		return c, fmt.Errorf("unexpected argument %q", set.Arg(0))
	}
	if c.port < 0 || c.port > 65535 {
		return c, fmt.Errorf("invalid port %d (use 0-65535)", c.port)
	}
	return c, nil
}

func usage() string {
	return fmt.Sprintf(`%s %s: explore your Homebrew packages in the browser

Usage:
  %s [options]

Options:
  -p, --port <n>         port to listen on (default 8765; 0 picks a free port)
  -r, --refresh          re-read Homebrew at startup even if a cache exists
      --cache-dir <dir>  cache folder (default: your OS cache folder)
  -v, --version          print the version and exit
  -h, --help             show this help

It only listens on 127.0.0.1 and serves the UI at http://127.0.0.1:<port>.
`, appName, versionString(), appName)
}

// versionString prefers the -ldflags value, then Go's embedded build info.
func versionString() string {
	if version != "" {
		return version
	}
	if bi, ok := debug.ReadBuildInfo(); ok {
		if v := bi.Main.Version; v != "" && v != "(devel)" {
			return v
		}
		for _, s := range bi.Settings {
			if s.Key == "vcs.revision" && len(s.Value) >= 7 {
				return "dev-" + s.Value[:7]
			}
		}
	}
	return "dev"
}
