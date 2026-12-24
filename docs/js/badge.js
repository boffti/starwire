// README badges, served at r.starwire.foo/<owner>/<name>/ and shown in the badge picker on a repo's page:
//   badge.svg, badge-large.svg  the repo's category, with the best true thing we can say about its place there
//   gem.svg, gem-large.svg      "Hidden gem", for good
// The category badge follows the nightly refresh. Its ladder, first rung that holds, always about the subarea:
//   1 "#3 in Databases"         top ten by stars
//   2 "Rising #2 in Databases"  top five by this week's gain for its size (the Trending score)
//   3 "Trending in Databases"   on the Trending list
//   4 "#4 in Databases"         top ten among the repos under 1,000 stars (from 10 stars up), and it says so
//   5 "Databases"               every other repo, so a badge never disappears from a README
// A subarea needs MIN_PEERS repos (or MIN_PEERS small ones, for rung 4) before a rank in it means anything.
// Run `node docs/js/badge.js` to check the rules.

const TOP = 10, RISING = 5, MIN_PEERS = 5, SMALL = 1000, FLOOR = 10

// r: the repo; repos: every listed repo; subName: Map "area/sub" -> name
// fields: a, sa (area, subarea), s (stars), h (Trending score, 0 when not trending), sp (stars when first picked)
// Returns the badge in parts: name (the subarea), rank (a number, "up" for trending, or nothing), why (the line under
// the name), tag (the rank in words, for the small badge) and label (the whole thing in words, for screen readers)
export function badgeText(r, repos, subName) {
  const name = subName.get(`${r.a}/${r.sa}`)
  if (!name) return { name: "Open source pick", why: "Featured on starwire", label: "Open source pick" }
  const peers = repos.filter((x) => x.a === r.a && x.sa === r.sa), small = peers.filter((x) => x.s < SMALL)
  const place = (list, score) => list.filter((x) => score(x) > score(r)).length + 1 // ties share the better place
  if (peers.length >= MIN_PEERS) {
    const rank = place(peers, (x) => x.s), k = place(peers, (x) => x.h ?? 0)
    if (rank <= TOP) return { name, rank, why: "By stars on starwire", tag: `#${rank}`, label: `#${rank} in ${name}` }
    if (r.h > 0 && k <= RISING) return { name, rank: k, why: "Rising this week on starwire", tag: `rising #${k}`, label: `Rising #${k} in ${name}` }
  }
  if (r.h > 0) return { name, rank: "up", why: "Trending this week on starwire", tag: "trending", label: `Trending in ${name}` }
  if (r.s < SMALL && r.s >= FLOOR && small.length >= MIN_PEERS) { // below the floor a rank is mostly ties
    const k = place(small, (x) => x.s)
    if (k <= TOP) return { name, rank: k, why: "Under 1,000 stars on starwire", tag: `#${k} under 1k`, label: `#${k} under 1k in ${name}` }
  }
  return { name, why: "Featured on starwire", label: name }
}
const GEM = { name: "Hidden gem", why: "Featured on starwire", label: "Hidden gem" }
export const isGem = (r) => r.h > 0 && r.s < SMALL // on the Hidden gems list today: the site offers the badge to these
// Once earned it stays. There is no record of past gems, so this is the lasting part of the rule: picked while small
export const wasGem = (r) => isGem(r) || (r.sp ?? SMALL) < SMALL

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

// A logo per area, built from parts cut like the gems: each part has a bevel lit from the upper left and a flat top.
// Drawn on a 48 by 48 grid. A part is [tone, outline]: c a cut part, d dark, l light, m a flat middle tone
const box = (x, y, w, h, c = 0) => (c ? [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]] : [[x, y], [x + w, y], [x + w, y + h], [x, y + h]])
const disc = (x, y, rad, n = 8, ry = rad) => Array.from({ length: n }, (_, i) => [x + Math.cos(((i + 0.5) / n) * TAU) * rad, y + Math.sin(((i + 0.5) / n) * TAU) * ry])
const slab = (y) => [["m", [[5, y], [5, y + 6], [12, y + 10.5], [24, y + 12], [36, y + 10.5], [43, y + 6], [43, y]]], ["c", disc(24, y, 20, 10, 7)]]
const LOGO = {
  ai: ["#8b5cf6", ["m", box(22.5, 7, 3, 9)], ["c", disc(24, 6, 4, 6)], ["m", box(2, 22, 6, 12, 2)], ["m", box(40, 22, 6, 12, 2)], ["c", box(6, 14, 36, 29, 8)], ["d", box(11, 21, 26, 11, 5)], ["l", disc(18, 26.5, 3.4)], ["l", disc(30, 26.5, 3.4)], ["d", box(18, 36, 12, 2.6, 1)]],
  dev: ["#22c55e", ["c", box(2, 6, 44, 36, 6)], ["d", box(7, 11, 34, 26, 3)], ["l", [[12, 16], [16.5, 16], [23.5, 24], [16.5, 32], [12, 32], [19, 24]]], ["l", box(25, 28.5, 11, 3.5)]],
  web: ["#0ea5e9", ["c", disc(24, 24, 21.5, 12)], ["line", [[3, 24], [45, 24]], [[7, 13.5], [24, 17], [41, 13.5]], [[7, 34.5], [24, 31], [41, 34.5]], [[24, 3], [24, 45]], [[24, 3], [15, 12], [12.5, 24], [15, 36], [24, 45]], [[24, 3], [33, 12], [35.5, 24], [33, 36], [24, 45]]]],
  infra: ["#3b82f6", ...[3, 17.5, 32].flatMap((y) => [["c", box(3, y, 42, 13, 4)], ["l", disc(12, y + 6.5, 2.4)], ["d", box(20, y + 5, 18, 3, 1)]])],
  data: ["#14b8a6", ...slab(33), ...slab(21.5), ...slab(10)],
  security: ["#f43f5e", ["c", [[24, 2], [42, 8.5], [40.5, 27], [24, 46], [7.5, 27], [6, 8.5]]], ["d", disc(24, 19, 5.4)], ["d", [[22, 20], [26, 20], [29, 33], [19, 33]]]],
  productivity: ["#84cc16", ["c", box(4, 4, 40, 40, 9)], ["l", [[11.5, 24.5], [16, 20], [21.5, 25.5], [33, 13.5], [37.5, 18], [21.5, 34.5]]]],
  media: ["#ec4899", ["c", [[8, 5], [13, 3], [42, 21], [42, 27], [13, 45], [8, 43]]]],
  communication: ["#06b6d4", ["m", [[10, 32], [25, 32], [11, 46]]], ["c", box(2, 4, 44, 31, 8)], ["l", disc(13.5, 19.5, 3.2)], ["l", disc(24, 19.5, 3.2)], ["l", disc(34.5, 19.5, 3.2)]],
  games: ["#d946ef", ["c", [[13, 10], [35, 10], [42, 15], [47, 34], [43, 39.5], [38, 38], [31, 30], [17, 30], [10, 38], [5, 39.5], [1, 34], [6, 15]]], ["l", [[13, 14.5], [17, 14.5], [17, 18], [20.5, 18], [20.5, 22], [17, 22], [17, 25.5], [13, 25.5], [13, 22], [9.5, 22], [9.5, 18], [13, 18]]], ["l", disc(31, 22.8, 2.6)], ["l", disc(36.5, 17.2, 2.6)]],
  hardware: ["#f97316", ...[13, 22, 31].flatMap((t) => [["m", box(t, 1.5, 4, 45)], ["m", box(1.5, t, 45, 4)]]), ["c", box(8, 8, 32, 32, 4)], ["d", box(16, 16, 16, 16, 3)], ["l", disc(24, 24, 3.4, 4)]],
  system: ["#7087b0", ["m", [[19, 34], [29, 34], [31, 42], [17, 42]]], ["c", box(11, 40.5, 26, 5, 2)], ["c", box(2, 3, 44, 33, 5)], ["d", box(6.5, 7.5, 35, 24, 2)], ["m", box(10, 11, 16, 12, 1)], ["l", box(20, 16, 17, 12, 1)]],
  science: ["#10b981", ["l2", [[19, 6], [29, 6], [29, 18], [44, 40], [39, 46], [9, 46], [4, 40], [19, 18]]], ["m", box(15.5, 2, 17, 5, 1.5)], ["c", [[14, 27], [34, 27], [42, 39.5], [38, 44], [10, 44], [6, 39.5]]], ["l", disc(20, 35, 2.8)], ["l", disc(28.5, 38.5, 2)], ["l", disc(26, 21.5, 1.8)]],
  finance: ["#eab308", ["c", disc(24, 24, 21.5, 12)], ["line", [[31, 17.5], [27.5, 14.5], [20.5, 14.5], [17, 17.5], [17, 20.5], [20, 23.5], [28, 24.5], [31, 27.5], [31, 30.5], [27.5, 33.5], [20.5, 33.5], [17, 30.5]], [[24, 10], [24, 38]]]],
  learning: ["#d97706", ["m", [[24, 13], [2, 8], [2, 40], [24, 46], [46, 40], [46, 8]]], ["c", [[23, 11], [15, 5.5], [5, 4], [5, 35], [15, 36.5], [23, 42]]], ["c", [[25, 11], [33, 5.5], [43, 4], [43, 35], [33, 36.5], [25, 42]]], ["line", [[10, 14], [18, 17]], [[10, 21], [18, 24]], [[38, 14], [30, 17]], [[38, 21], [30, 24]]]],
}
// the logo in a square of the given size at x, y
function logo(area, x, y, size) {
  const [color, ...parts] = LOGO[area] ?? LOGO.dev, [hue, sat] = hueSat(color), k = size / 48, S = Math.round(Math.min(sat, 0.8) * 100)
  const tone = (l) => `hsl(${Math.round(hue - (l - 50) * 0.3 + 360) % 360} ${S}% ${Math.round(l)}%)`, fill = (ps, f) => `<path d="${poly(ps, x, y, k)}" fill="${f}"/>`
  return parts.map(([kind, ...ps]) => {
    if (kind === "line") return `<path d="${ps.map((l) => poly(l, x, y, k).slice(0, -1)).join("")}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="${n1(k * 2.6)}" stroke-linejoin="round" stroke-linecap="round"/>`
    const o = ps[0]
    if (kind !== "c") return fill(o, { d: tone(15), l: "#fff", l2: tone(78), m: tone(36) }[kind])
    const cx = o.reduce((t, p) => t + p[0], 0) / o.length, cy = o.reduce((t, p) => t + p[1], 0) / o.length
    // the bevel is about four units wide whatever the part's size
    const top = o.map(([a, b]) => { const len = Math.hypot(a - cx, b - cy) || 1, q = Math.max(0.35, 1 - 4.5 / len); return [cx + (a - cx) * q, cy + (b - cy) * q] })
    const bevel = o.map((p, i) => { const j = (i + 1) % o.length, q = o[j], nx = q[1] - p[1], ny = p[0] - q[0], len = Math.hypot(nx, ny) || 1
      return fill([p, q, top[j], top[i]], tone(50 + ((-nx * 0.55 - ny * 0.83) / len) * 22)) }).join("")
    // a sheen over the upper left half of the flat top, like the stones have
    return bevel + fill(top, tone(52)) + `<path d="${poly(top.filter(([a, b]) => (a - cx) + (b - cy) <= 0.01 * size + 1), x, y, k)}" fill="#fff" fill-opacity=".16"/>`
  }).join("")
}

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

// The rank is drawn, not typed: cut at angles like the logos, and the same in every browser. Lines on a 10 by 16 grid
const GLYPH = {
  "#": [[3.6, 1, 2.4, 15], [8, 1, 6.8, 15], [0.4, 5.4, 10, 5.4], [0, 10.6, 9.6, 10.6]],
  0: [[3.5, 1.7, 6.5, 1.7, 8.3, 3.5, 8.3, 12.5, 6.5, 14.3, 3.5, 14.3, 1.7, 12.5, 1.7, 3.5, 3.5, 1.7, 6.5, 1.7]],
  1: [[1.6, 5, 5.4, 2.2, 5.4, 16]],
  2: [[1.7, 5.4, 1.7, 3.5, 3.5, 1.7, 6.5, 1.7, 8.3, 3.5, 8.3, 6.2, 1.9, 12.6, 1.9, 14.3, 10, 14.3]],
  3: [[1.7, 4.8, 1.7, 3.5, 3.5, 1.7, 6.5, 1.7, 8.3, 3.5, 8.3, 6.3, 6.6, 8, 8.3, 9.7, 8.3, 12.5, 6.5, 14.3, 3.5, 14.3, 1.7, 12.5, 1.7, 11.2], [3.6, 8, 6.6, 8]],
  4: [[7, 16, 7, 2.4, 1.8, 10.8, 10, 10.8]],
  5: [[9.4, 1.7, 1.9, 1.7, 1.9, 7, 6.5, 7, 8.3, 8.8, 8.3, 12.5, 6.5, 14.3, 3.5, 14.3, 1.7, 12.5, 1.7, 11.2]],
  6: [[8.3, 4.8, 8.3, 3.5, 6.5, 1.7, 3.5, 1.7, 1.7, 3.5, 1.7, 12.5, 3.5, 14.3, 6.5, 14.3, 8.3, 12.5, 8.3, 9, 6.5, 7.2, 1.7, 7.2]],
  7: [[0.4, 1.7, 8.4, 1.7, 8.4, 3.6, 4, 16]],
  8: [[6.6, 8, 8.3, 6.3, 8.3, 3.5, 6.5, 1.7, 3.5, 1.7, 1.7, 3.5, 1.7, 6.3, 3.4, 8, 6.6, 8, 8.3, 9.7, 8.3, 12.5, 6.5, 14.3, 3.5, 14.3, 1.7, 12.5, 1.7, 9.7, 3.4, 8]],
  9: [[1.7, 11.2, 1.7, 12.5, 3.5, 14.3, 6.5, 14.3, 8.3, 12.5, 8.3, 3.5, 6.5, 1.7, 3.5, 1.7, 1.7, 3.5, 1.7, 7, 3.5, 8.8, 8.3, 8.8]],
  up: [[0.6, 13, 5, 8, 8, 11, 14, 4], [8.4, 3.4, 14.4, 3.4, 14.4, 9.4]],
}
// the rank at x, y and the width it takes. The # is smaller and quieter than the number
function rankMark(rank, x, y) {
  if (!rank) return ["", 0]
  const draw = (g, at, top, k, w, dim = "") => `<path d="${GLYPH[g].map((l) => l.reduce((d, v, i) => d + (i % 2 ? ` ${n1(top + v * k)}` : `${i ? "L" : "M"}${n1(at + v * k)}`), "")).join("")}" stroke-width="${w}"${dim}/>`
  if (rank === "up") return [`<g class="n" fill="none">${draw("up", x, y + 1, 1.5, 4)}</g>`, 24]
  const digits = [...String(rank)], out = [draw("#", x, y + 1, 0.95, 1.9, ' stroke-opacity=".65"')]
  let at = x + 12.5
  for (const g of digits) { out.push(draw(g, at, y, 1.62, 4.6)); at += (g === "1" ? 12.5 : 18) }
  return [`<g class="n" fill="none">${out.join("")}</g>`, Math.ceil(at - x) - 1]
}
// "starwire" stands out from the rest of its line
const brand = (why) => esc(why).replace(/starwire$/, '<tspan class="t" font-weight="600">starwire</tspan>')

// 56px high, in GitHub's own type and colours. One file does for GitHub's light and dark pages: it carries its own
// background, so it stays readable when the reader's system and GitHub disagree. The stone has one small glint, none for people who ask for less motion
function large(r, { name, rank, why, label }, gem) {
  const [hue, sat] = hueSat((LOGO[r.a] ?? LOGO.dev)[0]), ink = (l) => `hsl(${Math.round(hue)} ${Math.round(Math.min(sat, 0.8) * 100)}% ${l}%)`
  const [mark, wide] = rankMark(rank, 62, 15), x = 62 + (wide ? wide + 12 : 2), w = x + Math.max(width(name, 16), width(why, 12) + 2) + 16
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="56" viewBox="0 0 ${w} 56" role="img" aria-label="${esc(`${label}. ${why}`)}"><title>${esc(`${label}. ${why}`)}</title>` +
    `<style>.b{fill:#fff;stroke:#d1d9e0}.t{fill:#1f2328}.m{fill:#59636e}.n{stroke:${ink(38)}}@media(prefers-color-scheme:dark){.b{fill:#0d1117;stroke:#3d444d}.t{fill:#f0f6fc}.m{fill:#9198a1}.n{stroke:${ink(66)}}}@media(prefers-reduced-motion:no-preference){.g{animation:g 8s ease-in-out infinite}}@keyframes g{0%,70%{transform:translateX(0)}85%,to{transform:translateX(120px)}}</style>` +
    `<rect class="b" x=".5" y=".5" width="${w - 1}" height="55" rx="6"/>${gem ? stone(r, 32, 28, 20) : logo(r.a, 10, 8, 40)}${mark}` +
    // the glint waits off to the left of the stone, held inside a small viewport of its own so no clip-path id is needed
    (gem ? `<svg x="16" y="10" width="32" height="36"><path class="g" d="M-30-6h8L-34 42h-8z" fill="#fff" fill-opacity=".4"/></svg>` : "") +
    `<g font-family="${FONT}"><text class="t" x="${x}" y="26" font-size="16" font-weight="600" textLength="${width(name, 16)}">${esc(name)}</text><text class="m" x="${x}" y="43" font-size="12" textLength="${width(why, 12) + 2}">${brand(why)}</text></g></svg>`
}
// 20px high, the shape and type of the badges READMEs already keep in a row: starwire, the subarea, then its rank on a brighter end
function small(r, { name, tag, label }, gem) {
  const [hue, sat] = gem ? hueSat(r.gc) : hueSat((LOGO[r.a] ?? LOGO.dev)[0]), fill = (l) => `hsl(${Math.round(hue)} ${sat < 0.1 ? 4 : 48}% ${l}%)`
  const len = verdana(name), end = tag ? Math.round(verdana(tag) * 1.08) : 0, mid = 74 + len + 14, w = mid + (tag ? end + 14 : 0)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="20" role="img" aria-label="starwire: ${esc(label)}"><title>starwire: ${esc(label)}</title>` +
    `<rect width="${w}" height="20" rx="3" fill="${fill(tag ? 36 : 24)}"/>${tag ? `<path d="M74 0h${mid - 74}v20H74z" fill="${fill(20)}"/>` : ""}<path d="M0 3a3 3 0 0 1 3-3h71v20H3a3 3 0 0 1-3-3z" fill="#21262d"/>${gem ? stone(r, 12, 10, 7.5) : logo(r.a, 4, 3, 14)}` +
    `<g font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" fill="#fff"><text x="23" y="14" textLength="45">starwire</text><text x="81" y="14" textLength="${len}">${esc(name)}</text>${tag ? `<text x="${mid + 7}" y="14" font-weight="700" textLength="${end}">${esc(tag)}</text>` : ""}</g></svg>`
}
// kind: badge, badge-large, gem or gem-large. null when the repo hasn't earned a gem
export function badgeSVG(kind, r, repos, subName) {
  const gem = kind.startsWith("gem")
  if (gem && !wasGem(r)) return null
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
  assert.equal(t(hot, swap(hot)), "Rising #1 in Databases | Rising this week on starwire") // the smallest repo wins rung 2
  const crowd = all.map((x, i) => ({ ...x, h: i < 10 ? 9 : x.h })), sixth = { ...big[11], h: 1 }
  assert.equal(t(sixth, crowd.map((x) => (x.r === sixth.r ? sixth : x))), "Trending in Databases | Trending this week on starwire")
  assert.equal(t(little[0]), "#1 under 1k in Databases | Under 1,000 stars on starwire")
  assert.equal(t(little[10]), "Databases | Featured on starwire")
  assert.equal(t(tiny), "R&D <x> | Featured on starwire") // a subarea of one gets no rank
  assert.equal(t({ r: "o/x", a: "no", sa: "pe", s: 1, h: 0 }), "Open source pick | Featured on starwire")
  // a gem keeps its badge after it grows or stops trending; a repo that was already big when picked never had one
  assert.deepEqual([{ h: 2, s: 300, sp: 90 }, { h: 0, s: 9000, sp: 90 }, { h: 5, s: 9000, sp: 4000 }, { h: 0, s: 9000 }].map(wasGem), [true, true, false, false])
  assert.equal(badgeSVG("gem", big[0], all, sub), null)
  for (const x of all) assert.match(badgeSVG("badge-large", x, all, sub), /^<svg[^>]* width="\d+"/) // whole pixels, or the edges blur
  for (let n = 1; n <= TOP; n++) assert.ok(rankMark(n, 0, 0)[0].split("<path").length === String(n).length + 2 && !/NaN|undefined/.test(rankMark(n, 0, 0)[0]))
  for (const kind of ["badge", "badge-large", "gem", "gem-large"]) for (const a of Object.keys(LOGO)) {
    const x = badgeSVG(kind, { ...tiny, a: kind[0] === "g" ? "data" : a, r: `o/${a}` }, all, sub)
    assert.ok(x.startsWith("<svg") && !/NaN|undefined/.test(x), `${kind} ${a}`)
  }
  assert.ok(badgeSVG("badge", little[0], all, sub).includes(">#1 under 1k<")) // no second line, so the rank carries the "under 1k"
  assert.ok(badgeSVG("badge", tiny, all, sub).includes("R&amp;D &lt;x&gt;"))
  assert.equal(badgeSVG("gem-large", tiny, all, sub), badgeSVG("gem-large", tiny, all, sub)) // same repo, same stone
  console.log("badge rules ok")
}
