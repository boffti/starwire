# starwire

Discover open source from your terminal: what's trending this week, hidden gems most people haven't seen yet, and the
latest finds.

```
$ npx starwire -n 3

Trending this week 3 of 1,535

  1  anthropics/rattle  ★ 32.5k  +32.5k this week  Rust
     Research Rust-like dependently typed language for verified, fast programs
  2  jonathanmuller/NoModem  ★ 11.1k  +11.1k this week  C
     Software-defined LTE on an ESP32-S3 with a SoftSIM and no modem chip
  3  walidboulanouar/freefall  ★ 41.8k  +18.5k this week  Python
     Voice and screen computer-use agent for macOS that works with any model
```

Hidden gems are trending repos that still have under 1,000 stars:

```
$ npx starwire gems --form desktop-app -n 2

Hidden gems 2 of 37

  1  RyanZhangNTU/codex-pacer  ★ 778  +478 this week  Swift
     macOS companion that tracks progress of Codex and Claude Code tasks
  2  tu95/Skypro  ★ 454  +370 this week  Swift
     macOS tool that hides computer-use input from the apps being clicked
```

It also finds open source alternatives to the apps you pay for:

```
$ npx starwire alt notion -n 2

Open source alternatives to Notion 2 of 13

  1  toeverything/AFFiNE  ★ 83.3k  +223 this week  TypeScript
     Open-source workspace for docs, whiteboards and planning with CRDT sync
  2  AppFlowy-IO/AppFlowy  ★ 80.8k  +251 this week  Dart
     Open source workspace for notes, wikis, and projects, with local data control
```

The list is the one behind [starwire.foo](https://starwire.foo): over 5,700 repos, each with a one-line summary,
refreshed once a day. It has alternatives to about 700 products.

## Get it

Run it without installing:

```bash
npx starwire
```

Or install it, and type `starwire` from then on:

```bash
npm install -g starwire
```

It needs [Node.js](https://nodejs.org) 22 or newer. There is no account and no key.

## Commands

| Command | What it shows |
|---|---|
| `starwire` | Trending this week: the most stars gained for a repo's size |
| `starwire gems` | Trending repos under 1,000 stars |
| `starwire new` | The latest additions to the list |
| `starwire search postgres gui` | Repos that match your words |
| `starwire alt notion` | Open source alternatives to a product, most stars first |
| `starwire alt` | Every product with an alternative, most first. Add `-n 30` for the top 30 |
| `starwire show starship/starship` | One repo in detail: license, platforms, last push and more |
| `starwire open starship/starship` | Its starwire page, in your browser |
| `starwire areas` | The areas you can filter by |

## Options

| Option | What it does | Examples |
|---|---|---|
| `-a`, `--area` | Only one area, or a smaller one inside it | `security`, `databases`, `dev/terminal` |
| `-l`, `--lang` | Only one main language | `rust`, `typescript` |
| `-f`, `--form` | Only one kind of thing | `cli`, `desktop-app`, `self-hosted`, `library` |
| `-p`, `--platform` | Only what runs there | `macos`, `linux`, `windows`, `docker` |
| `-n`, `--limit` | How many to show. The default is 10 | `25` |
| `--json` | Print JSON instead of text | |
| `-h`, `--help` | Print the help | |
| `-v`, `--version` | Print the version | |

The filters work with every list, and together:

```bash
starwire gems --form cli --platform macos
starwire search backup --area infra
starwire new --area coding-agents -n 5
```

Color is used only in a terminal, and not when `NO_COLOR` is set.

## In scripts and coding agents

`--json` prints JSON with [every field](https://github.com/boffti/starwire/blob/main/data/README.md):

```bash
starwire gems --json | jq -r '.[].url'
```

| Exit code | Meaning |
|---|---|
| 0 | It worked. With `--json`, an empty list is `[]` and still 0 |
| 1 | Nothing was found, or the list couldn't be downloaded |
| 2 | The command needs changing: an unknown command, option or area, or a name that fits more than one thing |

Messages about 1 and 2 go to stderr.

## What it does on your computer

It downloads the public list from GitHub (about 1.3 MB) and keeps a copy, checking for a newer one when the copy is
over six hours old. Without a connection it uses that copy. It has no dependencies and sends no usage data.

The copy is in `~/.cache/starwire`, or in `%LOCALAPPDATA%\starwire` on Windows. Delete that folder at any time.

It is tested on macOS. It should work on Linux and Windows too, but hasn't been tried there yet: please
[report anything that breaks](https://github.com/boffti/starwire/issues).

## Working on it

From a copy of [the repo](https://github.com/boffti/starwire):

```bash
node cli/starwire.js
npm test --prefix cli
```

The code and the list are [CC0](https://github.com/boffti/starwire/blob/main/LICENSE).
