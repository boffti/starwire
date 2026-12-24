# starwire

Find open source worth a look from your terminal: trending repos, hidden gems and alternatives to paid apps. It is the
list from [starwire.foo](https://starwire.foo), refreshed once a day.

```bash
npx starwire
npx starwire alt notion
```

Or install it with `npm install -g starwire`. It needs Node 22 or newer.

## Commands

| Command | What it shows |
|---|---|
| `starwire` | Trending this week |
| `starwire gems` | Trending repos under 1,000 stars |
| `starwire new` | Latest picks |
| `starwire search postgres gui` | Search the list |
| `starwire alt notion` | Open source alternatives to a product, most stars first |
| `starwire alt` | Every product with an alternative |
| `starwire show starship/starship` | One repo in detail |
| `starwire open starship/starship` | Its page on starwire, in your browser |
| `starwire areas` | The areas you can filter by |

Narrow any list, and combine filters as you like:

```bash
starwire --area databases --lang rust
starwire gems --form cli --platform macos --limit 20
```

## In scripts and coding agents

`--json` prints JSON with [every field](https://github.com/boffti/starwire/blob/main/data/README.md):

```bash
starwire alt slack --json | jq -r '.[].url'
```

When a list comes back empty, plain output exits with code 1 and `--json` prints `[]`. Mistakes, such as an unknown
area, print a message to stderr and exit with code 1.

## What it does on your computer

It downloads the public list from GitHub (about 1.3 MB) and keeps a copy in `~/.cache/starwire`, checking for a newer one
when the copy is over six hours old. Without a connection it uses that copy. It has no dependencies, needs no account
and sends no usage data.

## Working on it

```bash
node cli/starwire.js
npm test --prefix cli
```

The code and the list are [CC0](https://github.com/boffti/starwire/blob/main/LICENSE).
