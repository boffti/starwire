// README badges, served at r.starwire.foo/<owner>/<name>/ and shown in the badge picker on a repo's page:
//   badge.svg, badge-large.svg  the repo's category, with the best true thing we can say about its place there
//   gem.svg, gem-large.svg      "Hidden gem", for good
// The category badge follows the nightly refresh. Its ladder, first rung that holds, always about the subarea:
//   1 "#3 in Databases"         top ten by stars
//   2 "Rising #2 in Databases"  top five by a week's gain for its size (the Trending score), its best place in the last 30 days:
//                               told nightly, a third of these changed every day
//   3 "Trending in Databases"   on the Trending list at some point in the last 30 days
//   4 "#4 in Databases"         top ten among the repos under 1,000 stars (from 10 stars up), and it says so
//   5 "Passed 1,000 stars"      first picked under 1,000 and past it now, so growing never earns a worse badge
//   6 "Databases"               every other repo, and one that has been archived
// A subarea needs MIN_PEERS repos (or MIN_PEERS small ones, for rung 4) before a rank in it means anything.
// Past gems, places, old names and archived repos are remembered in data/badges.json, written by the daily update.
// Run `node docs/js/badge.js` to check the rules.

const TOP = 10, RISING = 5, MIN_PEERS = 5, SMALL = 1000, FLOOR = 10

const place = (r, list, score) => list.filter((x) => score(x) > score(r)).length + 1 // ties share the better place
// today's place on the Trending list of its subarea: 1 to RISING, one more for lower down, undefined when not on it
export function hotPlace(r, peers) {
  if (!(r.h > 0)) return
  return peers.length < MIN_PEERS ? RISING + 1 : Math.min(place(r, peers, (x) => x.h ?? 0), RISING + 1)
}

// r: the repo; repos: every listed repo; subName: Map "area/sub" -> name
// fields: a, sa (area, subarea), s (stars), h (Trending score, 0 when not trending), sp (stars when first picked),
// hb (best place in 30 days, from hotPlace), gm (its gem: [name, colour] when it earned it), old (archived)
// Returns the badge in parts: name (the subarea), rank (a number, or nothing), why (the line under
// the name), tag (the rank in words, for the small badge) and label (the whole thing in words, for screen readers)
export function badgeText(r, repos, subName) {
  const name = subName.get(`${r.a}/${r.sa}`)
  if (!name) return { name: "Open source pick", why: "Featured on starwire", label: "Open source pick" }
  const plain = { name, why: "Featured on starwire", label: name }
  if (r.old) return plain
  const peers = repos.filter((x) => x.a === r.a && x.sa === r.sa), small = peers.filter((x) => x.s < SMALL)
  if (peers.length >= MIN_PEERS) {
    const rank = place(r, peers, (x) => x.s)
    if (rank <= TOP) return { name, rank, why: "By stars on starwire", tag: `#${rank}`, label: `#${rank} in ${name}` }
  }
  const hot = r.hb ?? hotPlace(r, peers)
  if (hot <= RISING) return { name, rank: hot, why: "Rising this month on starwire", tag: `rising #${hot}`, label: `Rising #${hot} in ${name}` }
  if (hot) return { name, why: "Trending this month on starwire", tag: "trending", label: `Trending in ${name}` }
  if (r.s < SMALL && r.s >= FLOOR && small.length >= MIN_PEERS) { // below the floor a rank is mostly ties
    const k = place(r, small, (x) => x.s)
    if (k <= TOP) return { name, rank: k, why: "Under 1,000 stars on starwire", tag: `#${k} under 1k`, label: `#${k} under 1k in ${name}` }
  }
  if (r.sp < SMALL && r.s >= SMALL) return { name, why: "Passed 1,000 stars on starwire", tag: "passed 1k", label: `Passed 1,000 stars, in ${name}` }
  return plain
}
const GEM = { name: "Hidden gem", why: "Featured on starwire", label: "Hidden gem" }
export const isGem = (r) => r.h > 0 && r.s < SMALL // on the Hidden gems list today
export const wasGem = (r) => isGem(r) || !!r.gm // once earned it stays

// ---- emblems ----
const TAU = Math.PI * 2, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
// the same numbers for the same repo every time
function seeded(s) {
  let h = 2166136261
  for (const c of s.toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619)
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 2 ** 32 }
}

const n1 = (x) => +x.toFixed(1)
const poly = (ps, x, y, k) => `M${ps.map(([a, b]) => `${n1(x + a * k)} ${n1(y + b * k)}`).join("L")}z`

// A symbol and a colour per area: [hue, saturation, the area's icon from the sidebar (app.js) on its 24 by 24 grid]
const AREA = {
  ai: [262, 42, '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M12 8V4H8M9 13v2M15 13v2"/>'],
  dev: [155, 45, '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.4-.4-2.4z"/>'],
  web: [205, 55, '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'],
  infra: [222, 48, '<path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 4.5 12 3.5 3.5 0 0 0 6 19z"/>'],
  data: [182, 50, '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'],
  security: [350, 52, '<path d="M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10z"/>'],
  productivity: [95, 30, '<path d="M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'],
  media: [325, 42, '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 8l2.5-4.5h13L21 8M8.5 3.5 11 8M14 3.5 16.5 8"/>'],
  communication: [195, 48, '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>'],
  games: [285, 38, '<rect x="2" y="7" width="20" height="11" rx="4"/><path d="M7 11v4M5 13h4M15 12h.01M18 14h.01"/>'],
  hardware: [22, 55, '<rect x="6" y="6" width="12" height="12" rx="1.5"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>'],
  system: [215, 22, '<rect x="2" y="4" width="14" height="10" rx="1.5"/><path d="M6 18h6M9 14v4"/><rect x="17" y="9" width="5" height="11" rx="1"/>'],
  science: [165, 42, '<path d="M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3"/><path d="M7 15h10"/>'],
  finance: [42, 55, '<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .9-3 2s1.3 1.7 3 2 3 .9 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2"/>'],
  learning: [30, 45, '<path d="M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2zM22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z"/>'],
}
const symbol = (area, x, y, size, weight, stroke) => `<g transform="translate(${x} ${y}) scale(${size / 24})" fill="none" ${stroke} stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${(AREA[area] ?? AREA.dev)[2]}</g>`

// Hidden gems get a stone: the repo's name picks the cut, its language on GitHub picks the colour.
// Outlines on a unit circle, all convex so the same faceting works on each
const ring = (n, turn, rx = 1) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * TAU + turn) * rx, Math.sin((i / n) * TAU + turn)])
const both = (half) => [...half, ...half.map(([a, b]) => [-a, -b])]
const CUTS = [
  ring(10, TAU / 20), ring(12, TAU / 24, 0.8), ring(6, TAU / 12), ring(8, TAU / 16),
  both([[-0.42, -1], [0.42, -1], [0.78, -0.64], [0.78, 0.64]]), both([[-0.55, -0.92], [0.55, -0.92], [0.92, -0.55], [0.92, 0.55]]), // emerald, cushion
  both([[0, -1.08], [0.4, -0.6], [0.6, 0], [0.4, 0.6]]), // marquise
  [[0, -1.05], [0.42, -0.5], [0.76, 0.1], [0.72, 0.56], [0.42, 0.9], [0, 1], [-0.42, 0.9], [-0.72, 0.56], [-0.76, 0.1], [-0.42, -0.5]], // pear
  [[-0.62, -0.88], [0, -0.98], [0.62, -0.88], [0.92, -0.3], [0.62, 0.42], [0, 1.02], [-0.62, 0.42], [-0.92, -0.3]], // shield
]
function hueSat(hex) {
  const [r, g, b] = (/^#[0-9a-f]{6}$/i.test(hex ?? "") ? hex : "#e052b8").match(/[0-9a-f]{2}/gi).map((x) => parseInt(x, 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m
  return [d ? 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - Math.abs(M + m - 1)) : 0]
}
function stone(r, x, y, R) {
  const rnd = seeded(r.r), out = CUTS[Math.floor(rnd() * CUTS.length)], n = out.length, k = 0.56 + rnd() * 0.13
  const [hue, sat] = hueSat(r.gc), s = sat < 0.1 ? 8 : Math.round(Math.min(88, Math.max(58, sat * 100))) // a grey language makes smoky quartz
  const inner = out.map((p, i) => { const q = out[(i + 1) % n]; return [((p[0] + q[0]) / 2) * k, ((p[1] + q[1]) / 2) * k] })
  const d = (ps) => poly(ps, x, y, R)
  const facet = (ps, lift) => { // light falls from the upper left
    const cx = ps.reduce((t, p) => t + p[0], 0), cy = ps.reduce((t, p) => t + p[1], 0), l = 50 + ((-cx * 0.55 - cy * 0.83) / (Math.hypot(cx, cy) || 1)) * 20 + (rnd() - 0.5) * 20 + lift
    return `<path d="${d(ps)}" fill="hsl(${Math.round(hue - (l - 50) * 0.35 + 360) % 360} ${s}% ${Math.round(Math.max(20, Math.min(86, l)))}%)"/>` }
  return `<g stroke="#fff" stroke-opacity=".28" stroke-width="${(R / 48).toFixed(2)}" stroke-linejoin="round">${out.map((p, i) => facet([p, out[(i + 1) % n], inner[i]], -4) + facet([inner[(i + n - 1) % n], p, inner[i]], 6)).join("")}` +
    `<path d="${d(inner)}" fill="hsl(${Math.round(hue)} ${s}% 66%)"/><path d="${d(inner.slice(0, Math.ceil(n / 2) + 1))}" fill="#fff" fill-opacity=".2" stroke="none"/></g>`
}

// ---- drawing ----
// Advance widths, near enough to size the box; textLength then makes any renderer fit the words to it
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif"
const width = (t, size) => Math.round([...t].reduce((w, c) => w + (/[ilI.,:;!|' ]/.test(c) ? 0.27 : /[fjrt()\-]/.test(c) ? 0.36 : /[mwMW&%]/.test(c) ? 0.82 : /[A-Z0-9#]/.test(c) ? 0.64 : 0.56), 0) * size)
const verdana = (t) => Math.round([...t].reduce((w, c) => w + (/[ilI.,:;!|' ]/.test(c) ? 3.8 : /[mwMW&@#%]/.test(c) ? 9.6 : /[A-Z0-9]/.test(c) ? 7.4 : 6.5), 0))

const SERIF = "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,serif" // the first one the reader's device has

// 56px high, in GitHub's own colours. One file does for GitHub's light and dark pages: it carries its own background,
// so it stays readable when the reader's system and GitHub disagree
const frame = (w, says, css, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="56" viewBox="0 0 ${w} 56" role="img" aria-label="${esc(says)}"><title>${esc(says)}</title>` +
  `<style>.b{fill:#fff;stroke:#d1d9e0}.t{fill:#1f2328}.m{fill:#59636e}.h{stroke:#d1d9e0}@media(prefers-color-scheme:dark){.b{fill:#0d1117;stroke:#3d444d}.t{fill:#f0f6fc}.m{fill:#9198a1}.h{stroke:#3d444d}}${css}</style><rect class="b" x=".5" y=".5" width="${w - 1}" height="55" rx="6"/>${body}</svg>`
const words = (x, name, why, font, size, weight) => `<text class="t" x="${x}" y="26" font-family="${font}" font-size="${size}" font-weight="${weight}" textLength="${width(name, size)}">${esc(name)}</text><text class="m" x="${x}" y="43" font-family="${FONT}" font-size="12" textLength="${width(why, 12)}">${esc(why)}</text>`

// the area's symbol in its colour, the subarea, then the rank behind a hairline when there is one
function large(r, { name, rank, why, label }) {
  const [hue, sat] = AREA[r.a] ?? AREA.dev, n = rank ? String(rank) : "", w = 58 + Math.max(width(name, 17), width(why, 12)) + (n ? 26 : 18), end = n ? n.length * 15 + 42 : 0
  return frame(w + end, `${label}. ${why}`, `.c{stroke:hsl(${hue} ${sat + 20}% 42%)}@media(prefers-color-scheme:dark){.c{stroke:hsl(${hue} ${sat + 24}% 69%)}}`,
    symbol(r.a, 19.5, 15.5, 25, 1.54, 'class="c"') + words(58, name, why, SERIF, 17, 500) +
    (n ? `<path class="h" d="M${w - 4} 14v28"/><text class="t" x="${w + end / 2 - 2}" y="38" font-family="${SERIF}" font-size="28" text-anchor="middle" style="font-variant-numeric:lining-nums"><tspan class="m" font-size="19" dy="-2">#</tspan><tspan dx="1.5" dy="2">${n}</tspan></text>` : ""))
}
// The stone has one small glint, none for people who ask for less motion. It waits off to the left of the stone, held
// inside a small viewport of its own so no clip-path id is needed
const gemLarge = (r) => frame(64 + Math.max(width(GEM.name, 16), width(GEM.why, 12)) + 16, `${GEM.label}. ${GEM.why}`,
  "@media(prefers-reduced-motion:no-preference){.g{animation:g 8s ease-in-out infinite}}@keyframes g{0%,70%{transform:translateX(0)}85%,to{transform:translateX(120px)}}",
  stone(r, 32, 28, 20) + `<svg x="16" y="10" width="32" height="36"><path class="g" d="M-30-6h8L-34 42h-8z" fill="#fff" fill-opacity=".4"/></svg>` + words(64, GEM.name, GEM.why, FONT, 16, 600))
// 20px high, the shape and type of the badges READMEs already keep in a row: starwire, then the subarea and its rank
function small(r, { name, tag, label }, gem) {
  const [hue, sat] = gem ? hueSat(r.gc) : AREA[r.a] ?? AREA.dev, len = verdana(name), end = tag ? verdana(tag) : 0, w = 82 + len + (tag ? end + 8 : 0) + 7
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="starwire: ${esc(label)}"><title>starwire: ${esc(label)}</title>` +
    `<rect width="${w}" height="20" rx="3" fill="${gem ? `hsl(${Math.round(hue)} ${sat < 0.1 ? 4 : 34}% 24%)` : "#3a414a"}"/><path d="M0 3a3 3 0 0 1 3-3h72v20H3a3 3 0 0 1-3-3z" fill="#21262d"/>${gem ? stone(r, 12, 10, 7.5) : symbol(r.a, 5.5, 3.5, 13, 2.2, `stroke="hsl(${hue} ${sat + 24}% 72%)"`)}` +
    `<g font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" fill="#fff"><text x="23" y="14" textLength="45">starwire</text><text x="82" y="14" textLength="${len}">${esc(name)}</text>${tag ? `<text x="${90 + len}" y="14" fill-opacity=".8" textLength="${end}">${esc(tag)}</text>` : ""}</g></svg>`
}
// kind: badge, badge-large, gem or gem-large. null when the repo hasn't earned a gem
export function badgeSVG(kind, r, repos, subName) {
  const gem = kind.startsWith("gem")
  if (gem && !wasGem(r)) return null
  if (gem && r.gm) r = { ...r, r: r.gm[0], gc: r.gm[1] } // the stone it earned, whatever the repo is called or written in now
  if (kind === "gem-large") return gemLarge(r)
  return (kind.endsWith("-large") ? large : small)(r, gem ? GEM : badgeText(r, repos, subName), gem)
}

if (typeof process !== "undefined" && import.meta.url === `file://${process.argv[1]}`) {
  const { strict: assert } = await import("node:assert")
  const sub = new Map([["data/db", "Databases"], ["data/tiny", "R&D <x>"]])
  // 12 big databases (2,000 to 13,000 stars) and 12 small ones (10 to 120)
  const big = Array.from({ length: 12 }, (_, i) => ({ r: `o/big${i}`, a: "data", sa: "db", s: 13000 - i * 1000, h: 0, sp: 1500 }))
  const little = Array.from({ length: 12 }, (_, i) => ({ r: `o/small${i}`, a: "data", sa: "db", s: 120 - i * 10, h: 0, sp: 5 }))
  const tiny = { r: "o/t", a: "data", sa: "tiny", s: 9, h: 0, sp: 0 }, all = [...big, ...little, tiny]
  const t = (r, list = all) => { const x = badgeText(r, list, sub); return `${x.label} | ${x.why}` }, swap = (r) => all.map((x) => (x.r === r.r ? r : x))
  assert.equal(t(big[0]), "#1 in Databases | By stars on starwire")
  assert.equal(t(big[9]), "#10 in Databases | By stars on starwire")
  assert.equal(t(big[10]), "Databases | Featured on starwire") // 11th by stars and not small: still a badge
  const hot = { ...little[11], h: 3 }
  assert.equal(t(hot, swap(hot)), "Rising #1 in Databases | Rising this month on starwire") // the smallest repo wins rung 2
  const crowd = all.map((x, i) => ({ ...x, h: i < 10 ? 9 : x.h })), sixth = { ...big[11], h: 1 }
  assert.equal(t(sixth, crowd.map((x) => (x.r === sixth.r ? sixth : x))), "Trending in Databases | Trending this month on starwire")
  assert.equal(t(little[0]), "#1 under 1k in Databases | Under 1,000 stars on starwire")
  assert.equal(t(little[10]), "Databases | Featured on starwire")
  assert.equal(t(tiny), "R&D <x> | Featured on starwire") // a subarea of one gets no rank
  assert.equal(t({ r: "o/x", a: "no", sa: "pe", s: 1, h: 0 }), "Open source pick | Featured on starwire")
  // the best place of the month outlasts the day, but not a top ten by stars
  assert.equal(t({ ...little[11], hb: 2 }), "Rising #2 in Databases | Rising this month on starwire")
  assert.equal(t({ ...little[11], hb: 6 }), "Trending in Databases | Trending this month on starwire")
  assert.equal(t({ ...big[0], hb: 1 }), "#1 in Databases | By stars on starwire")
  assert.deepEqual([hot, sixth, big[0]].map((x) => hotPlace(x, x === sixth ? crowd : swap(hot))), [1, 6, undefined])
  assert.equal(t({ ...big[10], sp: 40 }), "Passed 1,000 stars, in Databases | Passed 1,000 stars on starwire")
  assert.equal(t({ ...big[0], old: 1, hb: 1 }), "Databases | Featured on starwire") // archived: the category, no rank
  // a gem keeps its badge after it grows or stops trending; being small when picked isn't enough
  assert.deepEqual([{ h: 2, s: 300 }, { h: 0, s: 9000, gm: ["o/x", "#fff"] }, { h: 5, s: 9000 }, { h: 0, s: 300, sp: 90 }].map(wasGem), [true, true, false, false])
  const gem = { ...tiny, gm: [tiny.r, "#3178c6"] }
  assert.equal(badgeSVG("gem-large", { ...gem, r: "new/name", gc: "#000", s: 9000 }, all, sub), badgeSVG("gem-large", gem, all, sub)) // renamed and rewritten: the same stone
  assert.equal(badgeSVG("gem", big[0], all, sub), null)
  for (const x of all) assert.match(badgeSVG("badge-large", x, all, sub), /^<svg[^>]* width="\d+"/) // whole pixels, or the edges blur
  for (const kind of ["badge", "badge-large", "gem", "gem-large"]) for (const a of Object.keys(AREA)) {
    const x = badgeSVG(kind, { ...tiny, a: kind[0] === "g" ? "data" : a, r: `o/${a}`, h: 1 }, all, sub)
    assert.ok(x.startsWith("<svg") && !/NaN|undefined/.test(x), `${kind} ${a}`)
  }
  assert.match(badgeSVG("badge-large", big[9], all, sub), />#<\/tspan><tspan[^>]*>10</)
  assert.ok(badgeSVG("badge", little[0], all, sub).includes(">#1 under 1k<")) // no second line, so the rank carries the "under 1k"
  assert.ok(badgeSVG("badge", tiny, all, sub).includes("R&amp;D &lt;x&gt;"))
  assert.equal(badgeSVG("gem-large", gem, all, sub), badgeSVG("gem-large", gem, all, sub)) // same repo, same stone
  console.log("badge rules ok")
}
