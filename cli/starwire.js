#!/usr/bin/env node
// starwire in the terminal. Reads the public data/repos.json, keeps a copy in the user's cache folder, sends nothing.
import { spawn } from "node:child_process"
import { mkdirSync, readFileSync, renameSync, statSync, utimesSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { parseArgs, stripVTControlCharacters } from "node:util"

const DATA = "https://raw.githubusercontent.com/boffti/starwire/main/data/repos.json"
const FRESH = 6 * 3600e3 // the list changes about once a day, and a check that finds no change downloads nothing
const GEM_STARS = 1000 // the site's cut for Hidden gems

const HELP = `starwire: open source worth a look, from https://starwire.foo

  starwire                      trending this week
  starwire gems                 trending repos under 1,000 stars
  starwire new                  latest picks
  starwire search <words>       search the list
  starwire alt <product>        open source alternatives to a product
  starwire alt                  every product with an alternative
  starwire show <owner/name>    one repo in detail
  starwire open <owner/name>    open its starwire page in the browser
  starwire areas                areas to use with --area

Narrow a list
  -a, --area <area>             ai, databases, dev/terminal ...
  -l, --lang <language>         rust, typescript ...
  -f, --form <kind>             cli, library, desktop-app, self-hosted ...
  -p, --platform <platform>     macos, linux, windows, docker ...
  -n, --limit <number>          how many to show (default 10)

  --json                        print JSON, with every field
  -h, --help    -v, --version

Exit codes: 0 normally, 1 when nothing is found or the list can't be downloaded, 2 for a wrong command or option.
`

class Oops extends Error { constructor(m, code) { super(m); this.code = code } } // a message for the user, not a bug
const fail = (m) => { throw new Oops(m, 1) } // nothing found, or no list to look in
const misuse = (m) => { throw new Oops(m, 2) } // the command itself needs changing

// ---- data

const cacheDir = () => join(process.env.XDG_CACHE_HOME || (process.platform === "win32" && process.env.LOCALAPPDATA) || join(homedir(), ".cache"), "starwire")

async function load() {
  const file = join(cacheDir(), "repos.json")
  let old, age = Infinity
  try { old = JSON.parse(readFileSync(file, "utf8")); age = Date.now() - statSync(file).mtimeMs } catch {}
  if (!Array.isArray(old?.repos)) old = null
  if (old && age < FRESH) return old.repos
  try {
    const res = await fetch(DATA, { headers: old?.etag ? { "If-None-Match": old.etag } : {}, signal: AbortSignal.timeout(30e3) })
    if (res.status === 304 && old) {
      try { utimesSync(file, new Date(), new Date()) } catch {}
      return old.repos
    }
    if (!res.ok) throw new Error(`GitHub answered ${res.status}`)
    const repos = await res.json()
    if (!Array.isArray(repos) || !repos.length) throw new Error("the list came back empty")
    // written aside and renamed, so a second starwire running now never reads half a file
    try {
      mkdirSync(cacheDir(), { recursive: true })
      writeFileSync(`${file}.${process.pid}`, JSON.stringify({ etag: res.headers.get("etag"), repos }))
      renameSync(`${file}.${process.pid}`, file)
    } catch {} // no cache folder to write to: download each time
    return repos
  } catch (e) {
    const why = e.cause?.code ?? e.message
    if (!old) fail(`Couldn't download the list (${why}). Check your connection and try again.`)
    console.error(`Couldn't refresh the list (${why}). Showing the copy from ${new Date(Date.now() - age).toISOString().slice(0, 10)}.`)
    return old.repos
  }
}

// ---- picking repos

const heat = (r) => (r.starsThisWeek ?? 0) / Math.sqrt(r.stars + 100) // the site's Trending order
const byHeat = (a, b) => heat(b) - heat(a)
const byStars = (a, b) => b.stars - a.stars
const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "")
const count = (list) => [...list.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1])

function narrow(repos, o) {
  const tests = {
    area: [(r) => [r.area, r.subarea, `${r.area}/${r.subarea}`], "Run starwire areas to see them all."],
    form: [(r) => r.forms], platform: [(r) => r.platforms],
    lang: [(r) => (r.language ? [r.language] : []), ""],
  }
  let out = repos
  for (const [k, [values, hint]] of Object.entries(tests)) {
    if (o[k] === undefined) continue
    const want = o[k].toLowerCase(), has = (r) => values(r).some((v) => v?.toLowerCase() === want)
    // checked against the whole list, so a typo is told apart from a filter that happens to leave nothing
    if (!repos.some(has)) misuse(`No ${k} called "${o[k]}". ${hint ?? `Pick from: ${count(repos.flatMap(values)).map((x) => x[0]).join(", ")}.`}`.trim())
    out = out.filter(has)
  }
  return out
}

async function search(repos, q) {
  // the site's own search. "npm pack" copies it next to this file; in the repo it is read from docs/
  const { makeIndex } = await import("./search.js").catch(() => import("../docs/js/search.js"))
  const docs = repos.map((r) => ({ r, s: r.stars, k: r.picks }))
  const find = makeIndex(docs, ({ r }) => ({
    owner: r.repo.split("/")[0], name: r.repo.split("/")[1], line: r.line, lang: r.language ?? "", tags: [...r.topics.slice(0, 5), ...r.tags].join(" "),
    alt: r.alternativeTo.join(" "), facets: [r.category, r.area, r.subarea, ...r.forms, ...r.platforms, ...r.worksWith].join(" "),
  }))
  return [...(find(q + " ") ?? [])].sort((a, b) => b[1] - a[1]).map(([d]) => d.r) // the space says the last word is finished
}

function findRepo(repos, asked) {
  if (!asked) misuse("Which repo? For example: starwire show starship/starship")
  const name = asked.toLowerCase().replace(/^(https?:\/\/)?(www\.)?github\.com\//, "").replace(/(\.git)?\/?$/, "")
  const hits = repos.filter((r) => (name.includes("/") ? r.repo : r.repo.split("/")[1]).toLowerCase() === name)
  if (hits.length > 1) misuse(`More than one repo is called ${asked}:\n${hits.sort(byStars).map((r) => `  ${r.repo}`).join("\n")}`)
  return hits[0] ?? fail(`${asked} isn't on starwire. Try: starwire search ${arg(name.split("/").at(-1))}`)
}

// ---- printing

const tty = process.stdout.isTTY
const color = tty && !process.env.NO_COLOR && process.env.TERM !== "dumb"
const paint = (n) => (s) => (color ? `\x1b[${n}m${s}\x1b[0m` : s)
const bold = paint(1), dim = paint(2), amber = paint(33), green = paint(32)
const link = (s, url) => (color ? `\x1b]8;;${url}\x1b\\${s}\x1b]8;;\x1b\\` : s)
// some of this is other people's text: keep escape codes, line breaks and invisible characters (marks that reverse the
// direction of text among them) away from the terminal
const clean = (s) => stripVTControlCharacters(String(s)).replace(/\p{Cf}+/gu, "").replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ")
// a name inside a command we suggest: quoted when the shell would trip on it, as with the & in Weights & Biases
const arg = (s) => (/^[\p{L}\p{N} ._+/:-]*$/u.test((s = clean(s))) ? s : `"${s.replace(/["$`\\]/g, "\\$&")}"`)
const cut = (s, w) => (tty && s.length > w ? s.slice(0, Math.max(1, w - 1)).trimEnd() + "…" : s)
const num = (n) => (n < 1000 ? `${n}` : Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n).toLowerCase())
const page = (r) => `https://starwire.foo/?page=${r.repo}`

function list(repos, o, { title, none, extra }) {
  const top = repos.slice(0, o.limit)
  if (o.json) return console.log(JSON.stringify(top, null, 2))
  if (!top.length) { process.exitCode = 1; return console.error(none ?? "Nothing matches.") }
  const width = (process.stdout.columns || 80) - 5
  console.log(`${bold(title)} ${dim(`${top.length} of ${repos.length.toLocaleString("en")}`)}\n`)
  top.forEach((r, i) => {
    const facts = [amber(`★ ${num(r.stars)}`), r.starsThisWeek > 0 && green(`+${num(r.starsThisWeek)} this week`), r.language && dim(clean(r.language)), extra && dim(extra(r))]
    console.log(`${dim(String(i + 1).padStart(3))}  ${link(bold(clean(r.repo)), page(r))}  ${facts.filter(Boolean).join("  ")}\n     ${cut(clean(r.line), width)}`)
  })
}

function show(r, o) {
  if (o.json) return console.log(JSON.stringify(r, null, 2))
  const day = (s) => s?.slice(0, 10)
  const rows = {
    Stars: `${r.stars.toLocaleString("en")}${r.starsThisWeek > 0 ? ` (+${r.starsThisWeek.toLocaleString("en")} this week)` : ""}`,
    Area: r.category, Kind: r.forms.join(", "), "Runs on": r.platforms.join(", "), "Works with": r.worksWith.join(", "), "Instead of": r.alternativeTo.join(", "),
    Language: r.language, License: r.license ?? "none found", Created: day(r.createdAt), "Last push": day(r.pushedAt), Picked: day(r.firstSeen),
    Website: r.homepage, GitHub: r.url, Starwire: page(r),
  }
  console.log(`${bold(clean(r.repo))}\n${clean(r.line)}\n`)
  for (const [k, v] of Object.entries(rows)) if (v) console.log(`${dim(k.padEnd(11))} ${clean(v)}`)
}

function open(r) {
  const url = page(r)
  console.log(url)
  const [cmd, ...args] = { darwin: ["open"], win32: ["rundll32", "url.dll,FileProtocolHandler"] }[process.platform] ?? ["xdg-open"]
  spawn(cmd, [...args, url], { stdio: "ignore", detached: true }).on("error", () => {}).unref() // no browser here: the address is printed
}

// ---- commands

async function main() {
  const str = (short) => ({ type: "string", short }), flag = (short) => ({ type: "boolean", ...(short && { short }) })
  let parsed
  try {
    parsed = parseArgs({ allowPositionals: true, options: { area: str("a"), lang: str("l"), form: str("f"), platform: str("p"), limit: str("n"), json: flag(), help: flag("h"), version: flag("v") } })
  } catch (e) { misuse(`${e.message.split(". ")[0]}. Run starwire --help to see the options.`) }
  const { values: o, positionals: [cmd = "trending", ...rest] } = parsed, words = rest.join(" ").trim()
  if (o.help || cmd === "help") return process.stdout.write(HELP)
  if (o.version) return console.log(JSON.parse(readFileSync(new URL("package.json", import.meta.url))).version)
  if (!["trending", "gems", "new", "search", "alt", "show", "open", "areas"].includes(cmd)) misuse(`No command called "${cmd}". Try: starwire search ${arg([cmd, words].join(" ").trim())}`)
  if (o.limit !== undefined && !/^[1-9]\d*$/.test(o.limit)) misuse("--limit takes a whole number from 1 up.")
  if (cmd === "search" && !words) misuse("Search for what? For example: starwire search postgres gui")
  const limited = o.limit !== undefined
  o.limit = Number(o.limit ?? 10)

  const all = await load()
  if (cmd === "show") return show(findRepo(all, rest[0]), o)
  if (cmd === "open") return open(findRepo(all, rest[0]))
  if (cmd === "areas") {
    const areas = count(all.map((r) => r.area)).map(([area, repos]) => ({ area, repos, subareas: Object.fromEntries(count(all.filter((r) => r.area === area).map((r) => r.subarea))) }))
    if (o.json) return console.log(JSON.stringify(areas, null, 2))
    return areas.forEach((a) => console.log(`${bold(a.area.padEnd(14))}${dim(String(a.repos).padStart(5))}  ${Object.keys(a.subareas).join(", ")}`))
  }

  const repos = narrow(all, o)
  if (cmd === "trending") return list(repos.filter((r) => r.trending).sort(byHeat), o, { title: "Trending this week" })
  if (cmd === "gems") return list(repos.filter((r) => r.trending && r.stars < GEM_STARS).sort(byHeat), o, { title: "Hidden gems", none: "No hidden gems match right now." })
  if (cmd === "new") return list([...repos].sort((a, b) => b.firstSeen.localeCompare(a.firstSeen) || byStars(a, b)), o, { title: "Latest picks", extra: (r) => r.firstSeen })
  if (cmd === "search") return list(await search(repos, words), o, { title: `"${words}"`, none: `Nothing found for "${words}".` })

  // alt: the exact product, or the only one whose name contains the words
  const products = count(repos.flatMap((r) => r.alternativeTo)), q = plain(words)
  if (!q) {
    const some = limited ? products.slice(0, o.limit) : products
    if (o.json) return console.log(JSON.stringify(some.map(([product, repos]) => ({ product, repos })), null, 2))
    return some.forEach(([p, n]) => console.log(`${dim(String(n).padStart(4))}  ${clean(p)}`))
  }
  const near = products.map((p) => p[0]).filter((p) => plain(p).includes(q)), hit = near.find((p) => plain(p) === q) ?? (near.length === 1 && near[0])
  if (!hit && near.length) misuse(`Which one?\n${near.map((p) => `  starwire alt ${arg(p)}`).join("\n")}`)
  if (!hit && o.json) return console.log("[]")
  if (!hit) fail(`No alternatives to "${words}" on the list yet. Try: starwire search ${arg(words)}`)
  list(repos.filter((r) => r.alternativeTo.includes(hit)).sort(byStars), o, { title: `Open source alternatives to ${clean(hit)}` })
  const others = near.filter((p) => p !== hit)
  if (others.length && !o.json) console.log(dim(`\nSimilar names: ${clean(others.join(", "))}`))
}

process.stdout.on("error", (e) => { if (e.code === "EPIPE") process.exit(0); throw e }) // "starwire | head" closes the pipe early
main().catch((e) => {
  if (!(e instanceof Oops)) throw e
  console.error(e.message)
  process.exitCode = e.code
})
