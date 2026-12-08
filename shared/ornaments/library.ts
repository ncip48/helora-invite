/**
 * Pustaka ornamen kurasi. Setiap ornamen adalah DATA (daftar node SVG) buatan kode, bukan string markup dan bukan upload:
 * tidak ada jalur bagi pengguna untuk menyisipkan SVG/skrip. Dirender oleh OrnamentSvg.vue dengan allowlist tag/atribut.
 * Semua ornamen memakai `currentColor`, jadi warnanya mengikuti tema/penempatan.
 */
export type SvgTag = 'g' | 'path' | 'circle' | 'ellipse' | 'line' | 'rect' | 'polygon' | 'polyline'
export interface SvgNode { t: SvgTag; a: Record<string, string | number>; c?: SvgNode[] }
export type OrnamentCategory = 'floral' | 'leaf' | 'frame' | 'divider' | 'motif'
export interface OrnamentDef { id: string; name: string; category: OrnamentCategory; viewBox: string; nodes: SvgNode[] }

export const ALLOWED_TAGS: ReadonlySet<string> = new Set(['g', 'path', 'circle', 'ellipse', 'line', 'rect', 'polygon', 'polyline'])
export const ALLOWED_ATTRS: ReadonlySet<string> = new Set([
  'd', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'points', 'transform',
  'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-opacity', 'stroke-opacity', 'opacity', 'fill-rule'
])

// ---------------------------------------------------------------- helper penyusun
const r2 = (x: number) => Math.round(x * 100) / 100
const el = (t: SvgTag, a: SvgNode['a'], c?: SvgNode[]): SvgNode => (c ? { t, a, c } : { t, a })
const grp = (transform: string, c: SvgNode[]) => el('g', { transform }, c)
const place = (x: number, y: number, ang: number, c: SvgNode[]) => grp(`translate(${r2(x)} ${r2(y)}) rotate(${r2(ang)})`, c)
const line = (d: string, w = 2, op = 0.85) => el('path', { d, fill: 'none', stroke: 'currentColor', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'stroke-opacity': op })

/** Bentuk daun/kelopak menghadap ke atas dari titik (0,0). */
const blade = (len: number, w: number) =>
  `M0 0C${r2(w)} ${r2(-len * 0.28)} ${r2(w * 0.85)} ${r2(-len * 0.78)} 0 ${r2(-len)}C${r2(-w * 0.85)} ${r2(-len * 0.78)} ${r2(-w)} ${r2(-len * 0.28)} 0 0Z`
const leaf = (x: number, y: number, len: number, w: number, ang: number, op = 0.9) => place(x, y, ang, [el('path', { d: blade(len, w), 'fill-opacity': op })])

/** Kelopak membulat (ujung halus) — lebih natural untuk bunga daripada bentuk daun runcing. */
const petal = (len: number, w: number) =>
  `M0 0C${r2(w * 1.3)} ${r2(-len * 0.18)} ${r2(w * 1.25)} ${r2(-len)} 0 ${r2(-len)}C${r2(-w * 1.25)} ${r2(-len)} ${r2(-w * 1.3)} ${r2(-len * 0.18)} 0 0Z`
const ring = (cx: number, cy: number, count: number, len: number, w: number, offset: number, op: number) =>
  Array.from({ length: count }, (_, i) => place(cx, cy, offset + (360 / count) * i, [el('path', { d: petal(len, w), 'fill-opacity': op })]))
/** Daun-daun yang menyembul di belakang bunga agar bunga "duduk" di atas dedaunan. */
const foliage = (cx: number, cy: number, len: number, angles: number[], op = 0.6) => angles.map((a) => leaf(cx, cy, len, len * 0.24, a, op))

const flower = (cx: number, cy: number, R: number, petals = 5): SvgNode[] => [
  ...ring(cx, cy, petals, R, R * 0.52, 0, 0.8),
  el('circle', { cx, cy, r: r2(R * 0.2), fill: '#ffffff', 'fill-opacity': 0.55 })
]
const peonyBloom = (cx: number, cy: number, R: number): SvgNode[] => [
  ...ring(cx, cy, 9, R, R * 0.36, 0, 0.34), ...ring(cx, cy, 8, R * 0.8, R * 0.32, 22, 0.46),
  ...ring(cx, cy, 7, R * 0.6, R * 0.28, 8, 0.62), ...ring(cx, cy, 6, R * 0.4, R * 0.24, 30, 0.8),
  el('circle', { cx, cy, r: r2(R * 0.1), fill: '#ffffff', 'fill-opacity': 0.6 })
]
const rose = (cx: number, cy: number, R: number): SvgNode[] => [
  el('circle', { cx, cy, r: r2(R * 0.8), 'fill-opacity': 0.55 }),
  ...ring(cx, cy, 7, R, R * 0.4, 10, 0.4), ...ring(cx, cy, 6, R * 0.74, R * 0.34, 36, 0.58), ...ring(cx, cy, 5, R * 0.5, R * 0.28, 5, 0.78),
  el('path', {
    d: `M${r2(cx - R * 0.22)} ${cy}A${r2(R * 0.22)} ${r2(R * 0.22)} 0 1 1 ${cx} ${r2(cy + R * 0.22)}A${r2(R * 0.42)} ${r2(R * 0.42)} 0 0 1 ${r2(cx + R * 0.38)} ${r2(cy - R * 0.08)}`,
    fill: 'none', stroke: '#ffffff', 'stroke-width': r2(Math.max(1, R * 0.05)), 'stroke-opacity': 0.6, 'stroke-linecap': 'round'
  })
]

/** Titik & sudut pada kurva Bezier kubik — untuk menempatkan daun sepanjang ranting. */
type P = [number, number]
const bez = (p: [P, P, P, P], t: number): { x: number; y: number; ang: number } => {
  const [a, b, c, d] = p; const u = 1 - t
  const x = u ** 3 * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t ** 3 * d[0]
  const y = u ** 3 * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t ** 3 * d[1]
  const dx = 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0])
  const dy = 3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1])
  return { x, y, ang: (Math.atan2(dy, dx) * 180) / Math.PI }
}
const curve = (p: [P, P, P, P]) => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`.replace(/,/g, ' ')

/** Daun berselang-seling di kiri/kanan ranting. `lean`: sudut daun terhadap arah ranting. */
const leavesAlong = (p: [P, P, P, P], count: number, len: number, w: number, lean = 55, from = 0.12, to = 0.96, op = 0.85): SvgNode[] =>
  Array.from({ length: count }, (_, i) => {
    const t = from + ((to - from) * i) / Math.max(1, count - 1)
    const { x, y, ang } = bez(p, t)
    const side = i % 2 === 0 ? 1 : -1
    const s = 1 - t * 0.35
    // arah daun "atas" = -90°; putar sejajar ranting lalu miring ke satu sisi
    return leaf(x, y, len * s, w * s, ang + 90 + side * lean, op)
  })

// ---------------------------------------------------------------- ornamen
const roseCorner = (): SvgNode[] => {
  const stem: [P, P, P, P] = [[6, 196], [12, 110], [84, 34], [200, 6]]
  return [
    line(curve(stem), 2.4, 0.8),
    ...leavesAlong(stem, 10, 32, 11, 58, 0.1, 0.95, 0.8),
    ...foliage(70, 70, 62, [20, 80, 140, 215, 280], 0.55), ...foliage(150, 28, 40, [60, 120, 250, 310], 0.55), ...foliage(28, 150, 40, [20, 150, 200, 300], 0.55),
    ...rose(70, 70, 36), ...rose(150, 28, 21), ...rose(28, 150, 21),
    ...flower(112, 50, 12, 5), ...flower(50, 112, 12, 5),
    ...([[178, 42], [188, 22], [42, 178], [22, 188]] as P[]).map(([x, y]) => el('circle', { cx: x, cy: y, r: 4, 'fill-opacity': 0.75 }))
  ]
}
const peony = (): SvgNode[] => [...foliage(100, 100, 96, [35, 145, 215, 325], 0.5), ...peonyBloom(100, 100, 72)]
const wildflowerSprig = (): SvgNode[] => {
  const stem: [P, P, P, P] = [[60, 0], [44, 80], [78, 150], [60, 246]]
  return [
    line(curve(stem), 2.2, 0.85),
    ...leavesAlong(stem, 8, 26, 8, 62, 0.1, 0.92, 0.8),
    ...[0.22, 0.46, 0.7].flatMap((t, i) => {
      const p = bez(stem, t); const dx = i % 2 ? 20 : -20
      return [line(`M${r2(p.x)} ${r2(p.y)}Q${r2(p.x + dx * 0.4)} ${r2(p.y - 8)} ${r2(p.x + dx)} ${r2(p.y - 6)}`, 1.6, 0.8), ...flower(p.x + dx, p.y - 6, 12 - i, 5)]
    }),
    el('circle', { cx: 60, cy: 248, r: 4.5, 'fill-opacity': 0.9 }), el('circle', { cx: 72, cy: 226, r: 3.4, 'fill-opacity': 0.75 }), el('circle', { cx: 48, cy: 214, r: 3, 'fill-opacity': 0.7 })
  ]
}
const eucalyptus = (): SvgNode[] => {
  const stem: [P, P, P, P] = [[6, 8], [70, 40], [150, 110], [228, 226]]
  const leaves = Array.from({ length: 12 }, (_, i) => {
    const t = 0.1 + (0.86 * i) / 11
    const { x, y, ang } = bez(stem, t); const side = i % 2 ? 1 : -1; const s = 1 - t * 0.4
    const nx = Math.cos(((ang + 90 * side) * Math.PI) / 180) * 9 * s, ny = Math.sin(((ang + 90 * side) * Math.PI) / 180) * 9 * s
    return grp(`translate(${r2(x + nx)} ${r2(y + ny)}) rotate(${r2(ang + side * 35)})`, [el('ellipse', { cx: 0, cy: 0, rx: r2(16 * s), ry: r2(10 * s), 'fill-opacity': 0.55 + (i % 3) * 0.12 })])
  })
  return [line(curve(stem), 2.4, 0.85), ...leaves, el('ellipse', { cx: 226, cy: 226, rx: 8, ry: 5, transform: 'rotate(50 226 226)', 'fill-opacity': 0.8 })]
}
const leafGarland = (): SvgNode[] => {
  const stem: [P, P, P, P] = [[0, 4], [110, 74], [290, 74], [400, 4]]
  return [
    line(curve(stem), 2.2, 0.8),
    ...leavesAlong(stem, 22, 26, 8.5, 62, 0.02, 0.98, 0.8),
    ...[0.25, 0.5, 0.75].flatMap((t) => { const p = bez(stem, t); return flower(p.x, p.y + 10, t === 0.5 ? 13 : 10, 5) })
  ]
}
const cornerFlourish = (): SvgNode[] => [
  line('M6 154V46Q6 6 46 6H154', 2.4, 0.9), line('M18 154V52Q18 18 52 18H154', 1.1, 0.55),
  line('M40 40C60 44 74 58 76 80C78 98 66 108 56 102C48 97 52 86 60 88', 1.8, 0.8),
  line('M40 40C44 60 58 74 80 76C98 78 108 66 102 56C97 48 86 52 88 60', 1.8, 0.8),
  ...foliage(40, 40, 26, [20, 110, 200, 290], 0.5), ...flower(40, 40, 15, 6),
  el('circle', { cx: 6, cy: 154, r: 4, 'fill-opacity': 0.9 }), el('circle', { cx: 154, cy: 6, r: 4, 'fill-opacity': 0.9 }),
  el('circle', { cx: 18, cy: 154, r: 2.6, 'fill-opacity': 0.7 }), el('circle', { cx: 154, cy: 18, r: 2.6, 'fill-opacity': 0.7 })
]
const dividerVine = (): SvgNode[] => {
  const stem: [P, P, P, P] = [[16, 22], [70, 2], [120, 42], [180, 22]]
  const half = (): SvgNode[] => [line(curve(stem), 1.8, 0.85), ...leavesAlong(stem, 6, 17, 6, 58, 0.14, 0.96, 0.8), el('circle', { cx: 16, cy: 22, r: 3, 'fill-opacity': 0.9 })]
  return [...half(), grp('translate(400 0) scale(-1 1)', half()), ...flower(200, 22, 12, 6)]
}
const dividerDiamond = (): SvgNode[] => [
  line('M20 14H170', 1.5, 0.8), line('M230 14H380', 1.5, 0.8),
  el('polygon', { points: '200,3 211,14 200,25 189,14' }),
  el('polygon', { points: '178,14 183,9 188,14 183,19', 'fill-opacity': 0.7 }), el('polygon', { points: '212,14 217,9 222,14 217,19', 'fill-opacity': 0.7 }),
  el('circle', { cx: 20, cy: 14, r: 2.5 }), el('circle', { cx: 380, cy: 14, r: 2.5 })
]
const star = (x: number, y: number, R: number, op: number) =>
  el('path', { d: `M0 ${-R}Q0 0 ${R} 0Q0 0 0 ${R}Q0 0 ${-R} 0Q0 0 0 ${-R}Z`, transform: `translate(${x} ${y})`, 'fill-opacity': op })
const sparkles = (): SvgNode[] => [
  star(56, 58, 30, 0.95), star(138, 38, 15, 0.8), star(118, 116, 20, 0.85), star(40, 142, 11, 0.7), star(166, 156, 24, 0.9),
  ...([[96, 18], [178, 92], [78, 176], [20, 96]] as P[]).map(([x, y]) => el('circle', { cx: x, cy: y, r: 2.6, 'fill-opacity': 0.8 }))
]
const ringPair = (): SvgNode[] => [
  el('circle', { cx: 82, cy: 66, r: 40, fill: 'none', stroke: 'currentColor', 'stroke-width': 6 }),
  el('circle', { cx: 128, cy: 66, r: 40, fill: 'none', stroke: 'currentColor', 'stroke-width': 6, 'stroke-opacity': 0.75 }),
  el('polygon', { points: '128,10 138,22 128,30 118,22' }), el('circle', { cx: 128, cy: 22, r: 2.6, fill: '#ffffff', 'fill-opacity': 0.7 })
]

export const ORNAMENTS = {
  'rose-corner': { id: 'rose-corner', name: 'Mawar sudut', category: 'floral', viewBox: '0 0 220 220', nodes: roseCorner() },
  peony: { id: 'peony', name: 'Peony', category: 'floral', viewBox: '0 0 200 200', nodes: peony() },
  'wildflower-sprig': { id: 'wildflower-sprig', name: 'Ranting bunga liar', category: 'floral', viewBox: '0 0 120 260', nodes: wildflowerSprig() },
  'eucalyptus-branch': { id: 'eucalyptus-branch', name: 'Ranting eukaliptus', category: 'leaf', viewBox: '0 0 240 240', nodes: eucalyptus() },
  'leaf-garland': { id: 'leaf-garland', name: 'Untaian daun', category: 'leaf', viewBox: '0 0 400 100', nodes: leafGarland() },
  'corner-flourish': { id: 'corner-flourish', name: 'Bingkai sudut', category: 'frame', viewBox: '0 0 160 160', nodes: cornerFlourish() },
  'divider-vine': { id: 'divider-vine', name: 'Pembatas sulur', category: 'divider', viewBox: '0 0 400 44', nodes: dividerVine() },
  'divider-diamond': { id: 'divider-diamond', name: 'Pembatas berlian', category: 'divider', viewBox: '0 0 400 28', nodes: dividerDiamond() },
  sparkles: { id: 'sparkles', name: 'Kilau bintang', category: 'motif', viewBox: '0 0 200 200', nodes: sparkles() },
  'ring-pair': { id: 'ring-pair', name: 'Sepasang cincin', category: 'motif', viewBox: '0 0 210 120', nodes: ringPair() }
} as const satisfies Record<string, OrnamentDef>

export type OrnamentId = keyof typeof ORNAMENTS
export const ORNAMENT_IDS = Object.keys(ORNAMENTS) as [OrnamentId, ...OrnamentId[]]
export const ORNAMENT_LIST: OrnamentDef[] = ORNAMENT_IDS.map((id) => ORNAMENTS[id])
export const CATEGORY_LABEL: Record<OrnamentCategory, string> = { floral: 'Bunga', leaf: 'Daun', frame: 'Bingkai', divider: 'Pembatas', motif: 'Motif' }

/** Serialisasi node → string SVG. Hanya untuk tooling/uji (kontak sheet); aplikasi merender lewat komponen Vue. */
export function nodesToSvg(def: OrnamentDef, color = '#5b4636'): string {
  const attrs = (a: SvgNode['a']) => Object.entries(a).filter(([k]) => ALLOWED_ATTRS.has(k)).map(([k, v]) => `${k}="${v}"`).join(' ')
  const render = (n: SvgNode): string => `<${n.t} ${attrs(n.a)}>${(n.c ?? []).map(render).join('')}</${n.t}>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${def.viewBox}" fill="${color}" color="${color}">${def.nodes.map(render).join('')}</svg>`
}

// ---------------------------------------------------------------- ornamen kustom (dari database)
export const ORNAMENT_KEY = /^[a-z0-9][a-z0-9-]{1,40}$/
export const ORNAMENT_CATEGORIES = ['floral', 'leaf', 'frame', 'divider', 'motif'] as const satisfies readonly OrnamentCategory[]

interface CustomBase { key: string; name: string; category: OrnamentCategory }
export interface CustomOrnamentSvg extends CustomBase { kind: 'svg'; viewBox: string; nodes: SvgNode[]; recolorable: boolean }
export interface CustomOrnamentImage extends CustomBase { kind: 'image'; url: string; width: number; height: number }
/** Definisi ornamen kustom yang dikirim ke renderer (dibekukan di snapshot undangan). */
export type CustomOrnamentDef = CustomOrnamentSvg | CustomOrnamentImage

export type ResolvedOrnament =
  | { kind: 'svg'; name: string; viewBox: string; nodes: readonly SvgNode[]; recolorable: boolean }
  | { kind: 'image'; name: string; url: string; width: number; height: number }

export const isBuiltinOrnament = (key: string): key is OrnamentId => Object.prototype.hasOwnProperty.call(ORNAMENTS, key)

/** Cari definisi ornamen: bawaan dulu, lalu kustom. Tidak dikenal → null (renderer melewatinya). */
export function resolveOrnament(key: string, custom?: Record<string, CustomOrnamentDef>): ResolvedOrnament | null {
  if (isBuiltinOrnament(key)) { const o = ORNAMENTS[key]; return { kind: 'svg', name: o.name, viewBox: o.viewBox, nodes: o.nodes, recolorable: true } }
  const c = custom && Object.prototype.hasOwnProperty.call(custom, key) ? custom[key] : undefined
  if (!c) return null
  return c.kind === 'svg' ? { kind: 'svg', name: c.name, viewBox: c.viewBox, nodes: c.nodes, recolorable: c.recolorable } : { kind: 'image', name: c.name, url: c.url, width: c.width, height: c.height }
}
export function ornamentAspect(r: ResolvedOrnament): number {
  if (r.kind === 'image') return r.width / Math.max(1, r.height)
  const v = r.viewBox.split(/\s+/).map(Number)
  return (v[2] ?? 1) / Math.max(1e-6, v[3] ?? 1)
}
