# Contributing to starwire

Thanks for helping. Here's how each kind of contribution works.

## Suggest a repo

Use the [submission form](https://github.com/boffti/starwire/issues/new?template=submit-repo.yml). Paste the repo link, pick a category if you like, and say what it does. Your own projects are welcome; tick the box that says you work on it.

Submissions are checked on the next update, usually within two days. The issue gets a reply and is closed with the result. A repo is added when it is public, not archived and has at least 10 stars.

## Show that your repo is listed

If your repo is on starwire, its page there has a **Get a badge** button under "Get started". Pick a badge and it copies the Markdown for your README, like this:

```markdown
[![Featured on starwire](https://r.starwire.foo/owner/repo/badge-large.svg)](https://starwire.foo/?page=owner/repo&ref=badge)
```

- **Category badge** (`badge-large.svg`, or `badge.svg` to match a row of small badges). Each area has its own symbol and colour. Next to it is your category and, when you have one, your rank: top ten by stars, top five rising this month, or top ten under 1,000 stars. It updates itself: if the rank goes, the category stays.
- **Hidden gem badge** (`gem-large.svg` or `gem.svg`), for repos that have been on the Hidden gems list. Your repo's name picks the cut of the stone and its language picks the colour. It never changes and it's yours to keep.

Both keep working if you rename or move your repo. The rules are in `docs/js/badge.js`.

## Suggest a collection

A collection is the open source stack for one kind of reader, like "For solopreneurs". [`docs/collections.json`](docs/collections.json) only says who it's for and what they need: each need is a short label followed by the products people usually pay for to fill it, in order of preference. Nobody picks the repos. Each need gets the top-ranked alternative to the first of those products that has a good one, in the same order its alternatives page uses, so a collection updates itself as rankings change. To propose one, add an entry with an `id`, a `title`, an `intro` and eight to fourteen `needs`.

## Please don't edit the list files by hand

These are generated on every update. Edits to them in a pull request would be overwritten, so these pull requests are closed. Use the submission form instead.

- `README.md` and everything in `lists/`
- `data/repos.json`
- `assets/badges/` and `assets/banner.svg`
- In `docs/`: `data/*.json`, `alternatives/`, `open-source/`, `feed.xml`, `top.xml`, `sitemap.xml` and `robots.txt`

The two `README.md` files in `data/` and `docs/data/` are written by hand, and fixes to them are welcome.

## Fix something on the site

The site at [starwire.foo](https://starwire.foo) is plain HTML, CSS and JavaScript in `docs/` (`index.html`, `css/style.css`, `js/app.js`). Pull requests for bugs, accessibility and small improvements are welcome. Open an issue first for anything bigger, so we can agree on it before you spend time.

To try it locally, serve the folder and open it:

```bash
python3 -m http.server 8000 --directory docs
```

There is no build step and there are no packages to install. Before you open a pull request:

- Load the home page, a repo page, and one page each under `/alternatives/` and `/open-source/`, and check the
  browser console for errors. Those last two are drawn ahead of time and load the same CSS and scripts.
- Look at it at phone width and in both light and dark.
- Leave `docs/data/`, `docs/alternatives/` and `docs/open-source/` alone: they are generated.

[AGENTS.md](AGENTS.md) has the full map of the repo and the checks, for people and coding agents alike.

## Improve the weekly email

The email's template, its wording and the instruction behind its short notes are in [`newsletter/`](newsletter/README.md).
`node newsletter/newsletter.mjs` builds a preview with no keys or packages. Ideas for sections are welcome as issues first.

## Report a problem

- A wrong category, a broken repo or a description that's off: open an issue with the repo link.
- A security issue: see [SECURITY.md](SECURITY.md).

Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).
