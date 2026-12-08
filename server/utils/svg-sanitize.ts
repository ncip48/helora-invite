import { XMLParser } from 'fast-xml-parser'
import { ALLOWED_TAGS, type SvgNode, type SvgTag } from '#shared/ornaments/library'
import { SVG_LIMITS } from '#shared/ornaments/schema'

const {
  maxBytes: MAX_BYTES,
  maxNodes: MAX_NODES,
  maxDepth: MAX_DEPTH,
  maxPathLength: MAX_D,
  maxTotalPathLength: MAX_TOTAL_D,
} = SVG_LIMITS

/**
 * Pengubah SVG → pohon node ber-allowlist. SVG masukan TIDAK pernah disimpan/dirender sebagai markup:
 * hanya tag bentuk dasar & atribut tervalidasi yang dipindahkan ke struktur data kita. Semua yang lain
 * (skrip, event handler, style/CSS, gambar tertanam, <use>, gradasi, filter, teks) ditolak dengan pesan yang jelas.
 */
export class SvgRejected extends Error { }
const rej = (m: string) => new SvgRejected(m)

const SHAPES: ReadonlySet<string> = ALLOWED_TAGS
const IGNORABLE = new Set(['title', 'desc', 'metadata'])
const NUMERIC = new Set(['cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'stroke-width'])
const UNIT_NUM = /^-?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?(px)?$/i
const PATH_CHARS = /^[MmLlHhVvCcSsQqTtAaZz0-9eE+\-.,\s]*$/
const TRANSFORM = /^(\s*(translate|scale|rotate|matrix|skewX|skewY)\(\s*[-+0-9.eE,\s]+\)\s*)+$/
const NAMED: Record<string, string> = { black: '#000000', white: '#ffffff', red: '#ff0000', green: '#008000', blue: '#0000ff', yellow: '#ffff00', orange: '#ffa500', purple: '#800080', pink: '#ffc0cb', gray: '#808080', grey: '#808080', brown: '#a52a2a', gold: '#ffd700', silver: '#c0c0c0', navy: '#000080', teal: '#008080', maroon: '#800000' }
const STYLE_PROPS = new Set(['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'fill-opacity', 'stroke-opacity', 'opacity', 'fill-rule', 'display', 'visibility'])
const REFERENCING = ['clip-path', 'mask', 'filter']

const num = (v: string, name: string): number => {
  if (!UNIT_NUM.test(v.trim())) throw rej(`Nilai "${name}" tidak didukung: ${v.slice(0, 30)} (gunakan angka tanpa persen/satuan).`)
  const n = parseFloat(v)
  if (!Number.isFinite(n) || Math.abs(n) > 100_000) throw rej(`Nilai "${name}" di luar batas.`)
  return n
}

/** Warna → 'none' | 'currentColor' | '#rrggbb'. Mode ikut-tema: semua warna nyata menjadi currentColor. */
function paint(raw: string, recolor: boolean): string {
  const v = raw.trim().toLowerCase()
  if (v === 'none' || v === 'transparent') return 'none'
  if (v === 'currentcolor') return 'currentColor'
  if (v.includes('url(')) throw rej('Isian/garis berupa gradasi atau pola (url) tidak didukung. Gunakan warna solid.')
  let hex: string | null = null
  const h3 = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(v)
  if (h3) hex = `#${h3[1]}${h3[1]}${h3[2]}${h3[2]}${h3[3]}${h3[3]}`
  else if (/^#[0-9a-f]{6}$/.test(v)) hex = v
  const rgb = /^rgb\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*\)$/.exec(v)
  if (rgb) hex = '#' + [rgb[1], rgb[2], rgb[3]].map((x) => Math.min(255, Number(x)).toString(16).padStart(2, '0')).join('')
  if (!hex && NAMED[v]) hex = NAMED[v]!
  if (!hex) {
    if (recolor && /^[a-z]+$/.test(v)) return 'currentColor' // nama warna lain: akan diganti warna tema
    throw rej(`Format warna tidak didukung: ${raw.slice(0, 30)}. Gunakan hex (#rrggbb).`)
  }
  return recolor ? 'currentColor' : hex
}

function parseStyle(style: unknown): Record<string, string> {
  if (typeof style !== 'string') return {}
  const out: Record<string, string> = {}
  for (const decl of style.split(';')) {
    const i = decl.indexOf(':'); if (i < 1) continue
    const k = decl.slice(0, i).trim().toLowerCase()
    if (STYLE_PROPS.has(k)) out[k] = decl.slice(i + 1).trim()
  }
  return out
}

type RawNode = Record<string, unknown> & { ':@'?: Record<string, string> }
const tagOf = (n: RawNode) => Object.keys(n).find((k) => k !== ':@')

export function sanitizeSvg(raw: string, opts: { recolor: boolean }): { viewBox: string; nodes: SvgNode[] } {
  if (Buffer.byteLength(raw, 'utf8') > MAX_BYTES) {
    throw rej('Berkas SVG terlalu besar (maksimal 2 MB).')
  }
  const text = raw.replace(/^\uFEFF/, '')
  if (/<!DOCTYPE|<!ENTITY|<!\[CDATA\[/i.test(text)) throw rej('SVG berisi DOCTYPE/ENTITY/CDATA yang tidak diizinkan.')

  let tree: RawNode[]
  try {
    tree = new XMLParser({
      preserveOrder: true, ignoreAttributes: false, attributeNamePrefix: '', ignoreDeclaration: true, ignorePiTags: true,
      parseAttributeValue: false, parseTagValue: false, trimValues: true, processEntities: true
    }).parse(text) as RawNode[]
  } catch { throw rej('Berkas bukan SVG yang valid.') }

  const rootRaw = tree.find((n) => ['svg', 'svg:svg'].includes(tagOf(n) ?? ''))
  if (!rootRaw) throw rej('Elemen <svg> tidak ditemukan.')
  const rootKey = tagOf(rootRaw)!
  const rootAttrs = rootRaw[':@'] ?? {}

  // viewBox
  let vb: number[] | null = null
  if (rootAttrs.viewBox) vb = rootAttrs.viewBox.trim().split(/[\s,]+/).map(Number)
  else if (rootAttrs.width && rootAttrs.height) vb = [0, 0, num(rootAttrs.width, 'width'), num(rootAttrs.height, 'height')]
  if (!vb || vb.length !== 4 || vb.some((n) => !Number.isFinite(n) || Math.abs(n) > 100_000) || (vb[2] ?? 0) <= 0 || (vb[3] ?? 0) <= 0 || (vb[2] ?? 0) > 10_000 || (vb[3] ?? 0) > 10_000) {
    throw rej('SVG harus memiliki viewBox yang valid (mis. 0 0 200 200).')
  }
  const viewBox = vb.map((n) => Math.round(n * 1000) / 1000).join(' ')

  let count = 0, totalD = 0, shapes = 0
  const conv = (item: RawNode, depth: number, asRoot = false): SvgNode | null => {
    const key = tagOf(item)
    if (!key || key === '#text') return null
    const tag = key.replace(/^svg:/, '')
    if (tag.includes(':')) return null // namespace editor (inkscape:, sodipodi:, ...)
    const kids = (item[key] as RawNode[] | undefined) ?? []
    if (!asRoot) {
      if (tag === 'defs') {
        if (kids.some((k) => { const t = tagOf(k); return t && t !== '#text' })) throw rej('SVG memakai <defs> (gradasi/clip/simbol) yang tidak didukung. Ekspor dengan warna solid dan tanpa clipping.')
        return null
      }
      if (IGNORABLE.has(tag)) return null
      if (!SHAPES.has(tag)) throw rej(`Elemen <${tag}> tidak didukung. Gunakan bentuk dasar (path, circle, ellipse, rect, line, polygon, polyline, g).`)
    }
    if (++count > MAX_NODES) throw rej(`SVG terlalu kompleks (maksimal ${MAX_NODES} elemen).`)
    if (depth > MAX_DEPTH) throw rej('SVG bersarang terlalu dalam.')

    const attrs = (item[':@'] ?? {}) as Record<string, string>
    const style = parseStyle(attrs.style)
    const all: Record<string, string> = { ...attrs, ...style }
    delete all.style
    if (all.display === 'none' || all.visibility === 'hidden') return null
    for (const r of REFERENCING) if (all[r] && all[r] !== 'none') throw rej(`Atribut ${r} tidak didukung.`)

    const a: Record<string, string | number> = {}
    for (const [k, v] of Object.entries(all)) {
      if (typeof v !== 'string') continue
      if (NUMERIC.has(k)) a[k] = num(v, k)
      else if (k === 'd' || k === 'points') {
        if (v.length > MAX_D) throw rej('Data path terlalu panjang.')
        if (!PATH_CHARS.test(v)) throw rej(`Data ${k} berisi karakter tidak valid.`)
        totalD += v.length; if (totalD > MAX_TOTAL_D) throw rej('SVG terlalu rumit (total data path terlalu besar).')
        a[k] = v.trim()
      } else if (k === 'transform') {
        if (v.length > 300 || !TRANSFORM.test(v)) throw rej('Nilai transform tidak didukung.')
        a[k] = v.trim()
      } else if (k === 'fill' || k === 'stroke') a[k] = paint(v, opts.recolor)
      else if (k === 'stroke-linecap') { if (!['butt', 'round', 'square'].includes(v)) throw rej('stroke-linecap tidak valid.'); a[k] = v }
      else if (k === 'stroke-linejoin') { if (!['miter', 'round', 'bevel'].includes(v)) throw rej('stroke-linejoin tidak valid.'); a[k] = v }
      else if (k === 'fill-rule') { if (!['nonzero', 'evenodd'].includes(v)) throw rej('fill-rule tidak valid.'); a[k] = v }
      else if (k === 'opacity' || k === 'fill-opacity' || k === 'stroke-opacity') {
        const n = num(v, k); if (n < 0 || n > 1) throw rej(`${k} harus antara 0 dan 1.`); a[k] = n
      }
      // atribut lain (id, class, on*, href, data-*, ...) dibuang tanpa jejak
    }
    const children = tag === 'g' || asRoot ? kids.map((k) => conv(k, depth + 1)).filter((n): n is SvgNode => !!n) : []
    if (!(tag === 'g' || asRoot)) shapes++
    return children.length ? { t: (asRoot ? 'g' : tag) as SvgTag, a, c: children } : { t: (asRoot ? 'g' : tag) as SvgTag, a }
  }

  const rootNode = conv({ [rootKey]: rootRaw[rootKey], ':@': rootAttrs } as RawNode, 0, true)
  if (!rootNode || shapes === 0) throw rej('Tidak ada bentuk yang dapat dirender di SVG ini.')
  const nodes = Object.keys(rootNode.a).length ? [rootNode] : (rootNode.c ?? [])
  return { viewBox, nodes }
}
