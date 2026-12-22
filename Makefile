WEB_DIR   := web
EMBED_DIR := app/web/dist
BIN       := brew-map
VERSION   := $(shell git describe --tags --always --dirty 2>/dev/null || echo dev)

.PHONY: all build web test run clean

all: build

# Build the frontend, then copy it where Go embeds it from.
web:
	cd $(WEB_DIR) && bun install --frozen-lockfile && bun run build
	find $(EMBED_DIR) -mindepth 1 ! -name .gitkeep -delete
	cp -R $(WEB_DIR)/dist/. $(EMBED_DIR)/

build: web
	go build -ldflags "-s -w -X main.version=$(VERSION)" -o $(BIN) ./app

test:
	cd $(WEB_DIR) && bun test
	go test ./...

run: build
	./$(BIN)

clean:
	rm -f $(BIN)
	find $(EMBED_DIR) -mindepth 1 ! -name .gitkeep -delete