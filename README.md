<p align="center"><img src="docs/logo.png" alt="brew-map logo" width="120"></p>

# brew-map

See what Homebrew has installed on your machine, and why it's there.

![Packages and their dependencies](docs/packages.png)

## Why I built this

Every time I ran a brew update, a lot of things got updated at once. Many of them were formulae I didn't even recognise, and I had no idea why they were on my machine.

Homebrew's own commands can tell you, but checking one package at a time gets tedious. I wanted to open one page, click a package like `poppler`, and see the whole picture. So I made brew-map.

## What you can do

- **Packages:** see what each one needs and what needs it
- **Commands:** see which commands your packages come with, and which are on your PATH
- **Cleanup:** see what happens if you remove something, before you do it
- **Insights:** a quick overview, including which packages have the biggest footprint

It runs entirely on your own machine. It only reads from Homebrew and never installs or removes anything for you.

![Cleanup](docs/cleanup.png)

![Commands](docs/commands.png)

![Insights](docs/insights.png)

## Try it

You need [Homebrew](https://brew.sh/), [Go](https://go.dev/) and [Bun](https://bun.sh/).

```sh
git clone https://github.com/anishgowda21/brew-map
cd brew-map
make build
./brew-map
```

Then open http://127.0.0.1:8765 in your browser.

Run `./brew-map --help` to see the other options.

## License

This project is licensed under the [MIT License](LICENSE).

