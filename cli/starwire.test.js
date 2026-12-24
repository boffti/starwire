// Runs the real command against a small made-up list, placed where it keeps its downloaded copy.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, test } from "node:test"

const root = mkdtempSync(join(tmpdir(), "starwire-")), file = join(root, "starwire", "repos.json")
after(() => rmSync(root, { recursive: true, force: true }))

const repo = (name, o = {}) => ({
  repo: name, url: `https://github.com/${name}`, line: `About ${name}`, area: "dev", subarea: "terminal", category: "Developer tools", forms: ["cli"], platforms: ["macos"],
  worksWith: [], tags: [], topics: [], alternativeTo: [], stars: 5000, starsThisWeek: 100, trending: true, language: "Rust", license: "MIT", homepage: null,
  createdAt: "2026-01-01T00:00:00Z", pushedAt: "2026-01-02T00:00:00Z", firstSeen: "2026-01-03", picks: 1, ...o,
})
const repos = [
  repo("big/routine", { stars: 200000, starsThisWeek: 500, alternativeTo: ["Weights & Biases", "Weights $HOME", "Weights Pro"] }),
  repo("small/gem", { stars: 900, starsThisWeek: 300, area: "data", subarea: "databases", line: "Desktop client for Postgres" }),
  repo("quiet/notes", { trending: false, starsThisWeek: null, language: null, stars: 40, firstSeen: "2026-02-01", alternativeTo: ["Notion", "Notion Calendar"] }),
  repo("other/notes", { trending: false, stars: 80, alternativeTo: ["Notion"], line: "Notes \x1b]0;hijack\x07\x1b[31mred\nline \u202egnp.exe\u200b\u2028end" }),
]
const save = (ageHours = 0, body = JSON.stringify({ etag: '"one"', repos })) => {
  mkdirSync(join(root, "starwire"), { recursive: true })
  writeFileSync(file, body)
  const t = new Date(Date.now() - ageHours * 3600e3)
  utimesSync(file, t, t)
}
// `net` is the code of a stand-in for fetch; by default any download fails the test
const run = (args, net = `throw new Error("no download expected")`) => spawnSync(process.execPath, [
  "--import", `data:text/javascript,${encodeURIComponent(`globalThis.fetch = async (url, o) => { ${net} }`)}`, new URL("starwire.js", import.meta.url).pathname, ...args,
], { encoding: "utf8", env: { ...process.env, XDG_CACHE_HOME: root } })
const names = (args, net) => { const p = run([...args, "--json"], net); assert.equal(p.status, 0, p.stderr); return JSON.parse(p.stdout).map((r) => r.repo) }

test("lists", () => {
  save()
  assert.deepEqual(names([]), ["small/gem", "big/routine"]) // gain for its size, not raw stars
  assert.deepEqual(names(["gems"]), ["small/gem"])
  assert.equal(names(["new"])[0], "quiet/notes")
  assert.deepEqual(names(["search", "postgres"]), ["small/gem"])
  assert.deepEqual(names(["new", "-n", "1"]), ["quiet/notes"])
})

test("filters", () => {
  save()
  for (const a of ["data", "databases", "data/databases", "DATA"]) assert.deepEqual(names(["--area", a]), ["small/gem"])
  assert.deepEqual(names(["gems", "--area", "terminal"]), []) // a real area with nothing in it isn't an error
  assert.match(run(["--form", "nope"]).stderr, /No form called "nope"\. Pick from: cli/)
  assert.equal(run(["gems", "--area", "terminal"]).status, 1)
})

test("alternatives", () => {
  save()
  assert.deepEqual(names(["alt", "notion"]), ["other/notes", "quiet/notes"]) // the exact name wins over the longer one
  assert.match(run(["alt", "notion"]).stdout, /Similar names: Notion Calendar/)
  assert.deepEqual(names(["alt", "calendar"]), ["quiet/notes"])
  assert.match(run(["alt", "noti"]).stderr, /Which one\?/)
  assert.equal(run(["alt", "zzz"]).status, 1)
  // the suggested commands can be pasted: names the shell would trip on are quoted, the rest stay plain
  const asked = run(["alt", "weights"]).stderr
  for (const line of ['alt "Weights & Biases"', 'alt "Weights \\$HOME"', "alt Weights Pro"]) assert.ok(asked.includes(`  starwire ${line}\n`), asked)
  assert.match(run(["alt", "a & b"]).stderr, /starwire search "a & b"/)
})

test("one repo", () => {
  save()
  for (const a of ["small/gem", "GEM", "https://github.com/small/gem/"]) assert.match(run(["show", a]).stdout, /^small\/gem\n/)
  assert.match(run(["show", "notes"]).stderr, /More than one repo[^]*other\/notes\n {2}quiet\/notes/)
  assert.match(run(["show", "no/such"]).stderr, /isn't on starwire/)
})

test("escape codes and hidden characters in someone's text never reach the terminal", () => {
  save()
  for (const args of [["alt", "notion"], ["show", "other/notes"]]) assert.doesNotMatch(run(args).stdout, /(?!\n)[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u)
})

test("bad input", () => {
  save()
  const wrong = [["bogus"], ["--bogus"], ["-n", "0"], ["-n", "x"], ["search"], ["show"], ["--area", "nope"], ["show", "notes"], ["alt", "noti"]]
  const missing = [["show", "no/such"], ["alt", "zzz"], ["search", "zzzzzz"], ["gems", "--area", "terminal"]]
  for (const args of [...wrong, ...missing]) {
    const p = run(args)
    assert.equal(p.status, wrong.includes(args) ? 2 : 1, args.join(" "))
    assert.doesNotMatch(p.stderr, /\n\s+at /, args.join(" ")) // a sentence, not a stack trace
  }
})

test("downloads", () => {
  const fresh = `return new Response(${JSON.stringify(JSON.stringify([repo("fresh/one")]))}, { headers: { etag: '"two"' } })`
  rmSync(file, { force: true })
  const none = run([], `throw new Error("offline")`)
  assert.match(none.stderr, /Couldn't download the list \(offline\)/)
  assert.equal(none.status, 1)
  assert.deepEqual(names([], fresh), ["fresh/one"])
  assert.deepEqual(names([]), ["fresh/one"]) // kept, so no second download
  assert.equal(JSON.parse(readFileSync(file, "utf8")).etag, '"two"')

  save(7) // old copy: unchanged, unreachable, broken answer, replaced
  assert.equal(names(["gems"], `if (o.headers["If-None-Match"] !== '"one"') throw new Error("no etag"); return new Response(null, { status: 304 })`).length, 1)
  assert.equal(names(["gems"]).length, 1) // the check counts as fresh
  for (const net of [`throw new Error("offline")`, `return new Response("no", { status: 500 })`, `return new Response("[]")`]) {
    save(7)
    const p = run(["gems"], net)
    assert.match(p.stdout, /small\/gem/)
    assert.match(p.stderr, /Showing the copy from/)
  }
  save(7)
  assert.deepEqual(names([], fresh), ["fresh/one"])
  save(0, "{half a fi")
  assert.deepEqual(names([], fresh), ["fresh/one"])
})
