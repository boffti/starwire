// "For you": orders repos for one reader, from areas they pick and, if they want, the repos they starred on GitHub.
// Everything happens in the reader's browser: the profile sits in localStorage and is never sent to starwire.
// Pure functions, no document or window, so the rules can be checked: node docs/js/foryou.js
// you: { areas: ["ai"], user: "name", stars: [[repo, language, topics]], hidden: ["owner/name"] }
const pairs = (r) => (r.a ? [`${r.a}/${r.sa}`, ...(r.mo ?? [])] : [])
// What a repo is, as features. A shared subarea says the most; a shared language alone says little.
const KIND = { s: 3, a: 1, t: 1.5, w: 1.5, l: 0.7 }
const TAGS = 4 // only a repo's best few tags count, so one with twenty topics doesn't win by volume
const features = (r) => [...new Set([...pairs(r).flatMap((p) => [`s:${p}`, `a:${p.split("/")[0]}`]), ...[...(r.tg ?? []), ...(r.t ?? [])].map((t) => `t:${t}`), ...(r.ww ?? []).map((w) => `w:${w}`), ...(r.g ? [`l:${r.g}`] : [])])]

export const hasProfile = (you) => you.areas.length > 0 || you.stars.length > 0

// repos the reader could be shown, each with fit (0 to 1), score, and a starred repo it resembles, best first.
// quality(r) is the site's own "Worth a look" score, read as a rank inside the repo's area: one runaway repo can't
// drown the fit, and a quiet area's best is as good a pick as a busy one's
export function rankFor(you, repos, quality) {
  if (!hasProfile(you)) return []
  const feats = new Map(repos.map((r) => [r, features(r)])), df = new Map()
  for (const fs of feats.values()) for (const f of fs) df.set(f, (df.get(f) ?? 0) + 1)
  const byName = new Map(repos.map((r) => [r.r.toLowerCase(), r]))
  const taste = new Map(), mine = []
  for (const [name, lang, topics] of you.stars) {
    const r = byName.get(name.toLowerCase()) // a starred repo we list has our labels; any other only has what GitHub says
    if (r) mine.push(r)
    for (const f of r ? feats.get(r) : new Set([...(lang ? [`l:${lang}`] : []), ...topics.map((t) => `t:${t}`)])) if (df.has(f)) taste.set(f, (taste.get(f) ?? 0) + 1)
  }
  // common among the reader's stars and rare on the list = telling. One star in common is a coincidence unless they have few
  const min = you.stars.length >= 20 ? 2 : 1
  for (const [f, n] of taste) n < min ? taste.delete(f) : taste.set(f, KIND[f[0]] * (n / you.stars.length) * Math.log(repos.length / df.get(f)))
  const starFit = (r) => {
    let sum = 0
    const tags = []
    for (const f of feats.get(r)) { const w = taste.get(f); if (w) f[0] === "t" ? tags.push(w) : (sum += w) }
    return sum + tags.sort((a, b) => b - a).slice(0, TAGS).reduce((a, b) => a + b, 0)
  }
  const areaFit = (r) => { const p = pairs(r).map((x) => x.split("/")[0]); return you.areas.includes(p[0]) ? 1 : p.some((a) => you.areas.includes(a)) ? 0.6 : 0 }
  const skip = new Set([...you.hidden, ...you.stars.map((s) => s[0])].map((n) => n.toLowerCase()))
  const pool = repos.filter((r) => !skip.has(r.r.toLowerCase()))
  const raw = new Map(pool.map((r) => [r, you.stars.length ? starFit(r) : 0])), top = Math.max(...raw.values(), 0) || 1
  const byArea = new Map(), good = new Map()
  for (const r of pool) byArea.get(r.a)?.push([r, quality(r) ?? -1]) ?? byArea.set(r.a, [[r, quality(r) ?? -1]])
  for (const rs of byArea.values()) rs.sort((a, b) => a[1] - b[1]).forEach(([r], i) => good.set(r, (i + 1) / rs.length))
  const both = you.areas.length && you.stars.length
  return pool.map((r) => { const s = raw.get(r) / top, a = areaFit(r), fit = both ? (s + a) / 2 : you.areas.length ? a : s
    return { r, fit, score: fit ** 1.5 * (0.25 + good.get(r)) } })
    .filter((x) => x.fit > 0).sort((a, b) => b.score - a.score)
    .map((x) => ({ ...x, like: () => closest(x.r, mine, feats, df, repos.length) }))
}

// the starred repo that most resembles this one, for the "Like ripgrep" line. Only the same subarea or three things in
// common earns the word "like"; otherwise none
function closest(r, mine, feats, df, n) {
  const own = new Set(feats.get(r))
  let best = null, most = 0
  for (const m of mine) {
    const shared = feats.get(m).filter((f) => own.has(f) && f[0] !== "l" && f[0] !== "a"), s = shared.reduce((t, f) => t + KIND[f[0]] * Math.log(n / df.get(f)), 0)
    if ((shared.length > 2 || shared.some((f) => f[0] === "s")) && s > most) [best, most] = [m, s]
  }
  return best
}

// the first n to show: best first, but each repo from an area, subarea or owner already shown counts for less, so eight picks aren't
// eight of the same thing and every area the reader picked gets a turn
export function spread(ranked, n) {
  const left = ranked.slice(0, 400), out = [], seen = new Map()
  const keys = ({ r }) => [[`a:${r.a}`, 0.85], [`s:${r.a}/${r.sa}`, 0.75], [`o:${r.r.split("/")[0]}`, 0.2]]
  while (out.length < n && left.length) {
    let at = 0, most = -1
    left.forEach((x, i) => { const s = keys(x).reduce((v, [k, cut]) => v * cut ** (seen.get(k) ?? 0), x.score); if (s > most) [at, most] = [i, s] })
    const [x] = left.splice(at, 1)
    out.push(x)
    for (const [k] of keys(x)) seen.set(k, (seen.get(k) ?? 0) + 1)
  }
  return out
}

// A GitHub user's latest public stars, up to 300, straight from GitHub to this browser. No key: GitHub allows 60 of these an hour per address
export async function fetchStars(user, get = fetch) {
  const out = []
  for (let page = 1; page <= 3; page++) {
    const res = await get(`https://api.github.com/users/${encodeURIComponent(user)}/starred?per_page=100&page=${page}`, { headers: { Accept: "application/vnd.github+json" } }).catch(() => null)
    if (!res?.ok) {
      if (out.length) break // some stars are better than none
      throw new Error(!res ? "Couldn't reach GitHub. Check your connection and try again." : res.status === 404 ? `GitHub has no user called ${user}.` : res.status === 403 || res.status === 429 ? "GitHub's hourly limit is used up. Try again in an hour, or pick areas instead." : "GitHub didn't answer properly. Try again in a minute.")
    }
    const list = await res.json()
    out.push(...list.map((r) => [r.full_name, r.language ?? "", (r.topics ?? []).slice(0, 8)]))
    if (list.length < 100) break
  }
  if (!out.length) throw new Error(`${user} has no public stars. Pick areas instead.`)
  return out
}

if (typeof process !== "undefined" && import.meta.url === `file://${process.argv[1]}`) {
  const { strict: assert } = await import("node:assert")
  const repo = (r, a, sa, x = {}) => ({ r, a, sa, t: [], ...x }), none = { areas: [], user: "", stars: [], hidden: [] }
  const list = [repo("a/db", "data", "databases", { g: "Rust", tg: ["sql"] }), repo("b/db2", "data", "databases", { g: "Go", tg: ["sql"] }), repo("c/game", "games", "engines", { g: "Rust" }), repo("d/chat", "ai", "chat"), repo("a/etl", "data", "pipelines")]
  const names = (x) => x.map((y) => y.r.r), q = () => 1
  assert.deepEqual(rankFor(none, list, q), [])
  assert.deepEqual(names(rankFor({ ...none, areas: ["games"] }, list, q)), ["c/game"])
  // a starred database brings up the other one first, never itself, and says why
  const db = rankFor({ ...none, stars: [["A/db", "Rust", []]] }, list, q)
  assert.equal(db[0].r.r, "b/db2"); assert.equal(db[0].like().r, "a/db"); assert(!names(db).includes("a/db")); assert(!names(db).includes("d/chat"))
  assert(!names(rankFor({ ...none, areas: ["data"], hidden: ["b/db2"] }, list, q)).includes("b/db2"))
  // a starred repo we don't list still counts, by its topics
  assert.equal(rankFor({ ...none, stars: [["x/unlisted", "", ["sql"]]] }, list, q).length, 2)
  // two picked areas both show up at the top, though one has the higher scores
  assert.deepEqual(new Set(spread(rankFor({ ...none, areas: ["data", "games"] }, list, (r) => (r.a === "data" ? 9 : 1)), 2).map((x) => x.r.a)), new Set(["data", "games"]))
  const reply = (status, body) => async () => ({ ok: status === 200, status, json: async () => body })
  assert.deepEqual(await fetchStars("me", reply(200, [{ full_name: "a/db", language: null, topics: ["sql"] }])), [["a/db", "", ["sql"]]])
  await assert.rejects(fetchStars("me", reply(404)), /no user/); await assert.rejects(fetchStars("me", reply(403)), /limit/); await assert.rejects(fetchStars("me", reply(200, [])), /no public stars/)
  console.log("for you rules ok")
}
