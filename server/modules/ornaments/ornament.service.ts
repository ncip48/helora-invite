import type { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { processImage } from '../../utils/image'
import { SvgRejected, sanitizeSvg } from '../../utils/svg-sanitize'
import { deleteMediaQuietly, mediaStorage, mediaUrl } from '../../utils/storage'
import { slugify } from '#shared/utils/slug'
import { svgNodeSchema, type ornamentCreateSchema, type ornamentUpdateSchema } from '#shared/ornaments/schema'
import { ORNAMENT_CATEGORIES, isBuiltinOrnament, type CustomOrnamentDef, type OrnamentCategory, type SvgNode } from '#shared/ornaments/library'
import { collectOrnamentKeys, resolveConfig } from '#shared/templates/registry'
import { randomBytes } from 'node:crypto'

const select = { id: true, key: true, name: true, category: true, kind: true, recolorable: true, viewBox: true, nodes: true, imageKey: true, width: true, height: true, isActive: true, createdAt: true } as const
type Row = Prisma.OrnamentGetPayload<{ select: typeof select }>
const cat = (c: string): OrnamentCategory => ((ORNAMENT_CATEGORIES as readonly string[]).includes(c) ? c : 'motif') as OrnamentCategory

/** Bentuk yang dipakai renderer & builder. */
export function toDef(r: Pick<Row, 'key' | 'name' | 'category' | 'kind' | 'recolorable' | 'viewBox' | 'nodes' | 'imageKey' | 'width' | 'height'>): CustomOrnamentDef | null {
  if (r.kind === 'SVG') {
    const nodes = z_nodes(r.nodes)
    return r.viewBox && nodes ? { kind: 'svg', key: r.key, name: r.name, category: cat(r.category), viewBox: r.viewBox, nodes, recolorable: r.recolorable } : null
  }
  const url = mediaUrl(r.imageKey)
  return url && r.width && r.height ? { kind: 'image', key: r.key, name: r.name, category: cat(r.category), url, width: r.width, height: r.height } : null
}
/** Data dari DB divalidasi ulang sebelum dikirim ke client (defense in depth). */
function z_nodes(v: unknown): SvgNode[] | null {
  if (!Array.isArray(v)) return null
  const out: SvgNode[] = []
  for (const n of v) { const p = svgNodeSchema.safeParse(n); if (!p.success) return null; out.push(p.data) }
  return out
}

/** Ornamen kustom yang dirujuk sebuah config → peta key → definisi (untuk renderer; ikut dibekukan di snapshot). */
export async function getCustomDefs(keys: string[]): Promise<Record<string, CustomOrnamentDef>> {
  if (!keys.length) return {}
  const rows = await prisma.ornament.findMany({ where: { key: { in: keys } }, select })
  return Object.fromEntries(rows.flatMap((r) => { const d = toDef(r); return d ? [[r.key, d] as const] : [] }))
}

/** Pastikan semua ornamen kustom yang dirujuk config benar-benar ada (dipanggil saat menyimpan template). */
export async function assertOrnamentsExist(keys: string[]) {
  const custom = keys.filter((k) => !isBuiltinOrnament(k))
  if (!custom.length) return
  const found = new Set((await prisma.ornament.findMany({ where: { key: { in: custom } }, select: { key: true } })).map((r) => r.key))
  const missing = custom.filter((k) => !found.has(k))
  if (missing.length) throw httpError(422, `Ornamen tidak ditemukan: ${missing.join(', ')}.`)
}

/** key → daftar nama template yang memakainya. */
async function usageMap(): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>()
  for (const t of await prisma.template.findMany({ select: { name: true, renderer: true, config: true } })) {
    for (const k of collectOrnamentKeys(resolveConfig(t.renderer, t.config))) if (!isBuiltinOrnament(k)) map.set(k, [...(map.get(k) ?? []), t.name])
  }
  return map
}

export async function listOrnaments() {
  const [rows, usage] = await Promise.all([prisma.ornament.findMany({ select, orderBy: [{ createdAt: 'desc' }] }), usageMap()])
  return rows.flatMap((r) => {
    const def = toDef(r)
    return def ? [{ id: r.id, isActive: r.isActive, def, usage: usage.get(r.key) ?? [] }] : []
  })
}

// ------------------------------------------------------------------ pembuatan / berkas

/** SVG dikenali dari isinya (bukan ekstensi/MIME dari client). */
const looksLikeSvg = (b: Buffer) => /^(<\?xml|<svg|<!--|<!doctype\s+svg)/i.test(b.subarray(0, 512).toString('utf8').replace(/^\uFEFF/, '').trimStart())

type Parsed =
  | { kind: 'SVG'; viewBox: string; nodes: SvgNode[]; recolorable: boolean }
  | { kind: 'IMAGE'; key: string; width: number; height: number }

async function parseFile(buffer: Buffer, recolorable: boolean, ownerId: string): Promise<Parsed> {
  if (looksLikeSvg(buffer)) {
    try {
      const svg = buffer.toString('utf8')
        .replace(/^\uFEFF/, '')
        .replace(
          /<svg\b([^>]*)>/i,
          (match, attrs: string) => {
            const normalized = attrs
              .replace(/\s+width\s*=\s*(["'])[^"']*\1/gi, '')
              .replace(/\s+height\s*=\s*(["'])[^"']*\1/gi, '')

            return `<svg${normalized}>`
          }
        )

      const { viewBox, nodes } = sanitizeSvg(svg, {
        recolor: recolorable
      })

      for (const [index, node] of nodes.entries()) {
        const result = svgNodeSchema.safeParse(node)

        if (!result.success) {
          console.error('[SVG NODE VALIDATION]', {
            index,
            node,
            issues: result.error.issues
          })

          throw new SvgRejected(
            `Struktur SVG tidak valid pada node ${index + 1}: ${result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
            }`
          )
        }
      }

      return {
        kind: 'SVG',
        viewBox,
        nodes,
        recolorable
      }
    } catch (e) {
      if (e instanceof SvgRejected) {
        throw httpError(422, e.message)
      }

      throw e
    }
  }
  // Gambar raster (PNG/WebP/JPG). Transparansi dipertahankan oleh konversi WebP.
  const img = await processImage(buffer, { max: 1200 })
  console.log("IMG ORNAMENT", img)
  const key = `ornaments/${ownerId}/${randomBytes(12).toString('hex')}.webp`
  await mediaStorage().put(key, img.buffer, img.mimeType)
  return { kind: 'IMAGE', key, width: img.width, height: img.height }
}

async function uniqueKey(base: string): Promise<string> {
  const root = slugify(base).slice(0, 36) || 'ornamen'
  for (let i = 1; i <= 50; i++) {
    const k = i === 1 ? root : `${root}-${i}`
    if (!isBuiltinOrnament(k) && k.length >= 2 && !(await prisma.ornament.findUnique({ where: { key: k }, select: { id: true } }))) return k
  }
  return `${root}-${randomBytes(3).toString('hex')}`
}

export async function createOrnament(input: z.output<typeof ornamentCreateSchema>, buffer: Buffer) {
  if (input.key && isBuiltinOrnament(input.key)) throw httpError(409, 'Key sama dengan ornamen bawaan.')
  if (input.key && (await prisma.ornament.findUnique({ where: { key: input.key }, select: { id: true } }))) throw httpError(409, 'Key ornamen sudah dipakai.')
  const key = input.key ?? (await uniqueKey(input.name))
  const parsed = await parseFile(buffer, input.recolorable, key)
  try {
    const row = await prisma.ornament.create({
      data: parsed.kind === 'SVG'
        ? { key, name: input.name, category: input.category, kind: 'SVG', recolorable: parsed.recolorable, viewBox: parsed.viewBox, nodes: parsed.nodes as unknown as Prisma.InputJsonValue }
        : { key, name: input.name, category: input.category, kind: 'IMAGE', recolorable: false, imageKey: parsed.key, width: parsed.width, height: parsed.height },
      select: { id: true, key: true }
    })
    return row
  } catch (e) {
    if (parsed.kind === 'IMAGE') await deleteMediaQuietly([parsed.key])
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') throw httpError(409, 'Key ornamen sudah dipakai.')
    throw e
  }
}

export async function updateOrnament(id: string, input: z.output<typeof ornamentUpdateSchema>) {
  const { count } = await prisma.ornament.updateMany({ where: { id }, data: input })
  if (!count) throw notFound('Ornamen')
}

/** Ganti berkas ornamen (key tetap, sehingga desain yang memakainya ikut berubah setelah disimpan ulang/dipublikasikan). */
export async function replaceOrnamentFile(id: string, buffer: Buffer, recolorable: boolean) {
  const cur = await prisma.ornament.findUnique({ where: { id }, select: { key: true, imageKey: true } })
  if (!cur) throw notFound('Ornamen')
  const parsed = await parseFile(buffer, recolorable, cur.key)
  try {
    await prisma.ornament.update({
      where: { id },
      data: parsed.kind === 'SVG'
        ? { kind: 'SVG', recolorable: parsed.recolorable, viewBox: parsed.viewBox, nodes: parsed.nodes as unknown as Prisma.InputJsonValue, imageKey: null, width: null, height: null }
        : { kind: 'IMAGE', recolorable: false, viewBox: null, nodes: Prisma.DbNull, imageKey: parsed.key, width: parsed.width, height: parsed.height }
    })
  } catch (e) { if (parsed.kind === 'IMAGE') await deleteMediaQuietly([parsed.key]); throw e }
  await releaseImage(cur.imageKey)
}

/** Hapus berkas gambar hanya bila tidak dirujuk snapshot undangan tayang mana pun. */
async function releaseImage(imageKey: string | null | undefined) {
  if (!imageKey) return
  const hit = await prisma.$queryRaw<{ n: number }[]>`SELECT 1 AS n FROM "Invitation" WHERE "publishedSnapshot"::text LIKE ${'%' + imageKey + '%'} LIMIT 1`
  if (!hit.length) await deleteMediaQuietly([imageKey])
}

export async function deleteOrnament(id: string) {
  const row = await prisma.ornament.findUnique({ where: { id }, select: { key: true, imageKey: true } })
  if (!row) throw notFound('Ornamen')
  const used = (await usageMap()).get(row.key)
  if (used?.length) throw httpError(409, `Ornamen dipakai template: ${[...new Set(used)].join(', ')}. Lepas dari desain template dulu, atau nonaktifkan saja.`)
  await prisma.ornament.delete({ where: { id } })
  await releaseImage(row.imageKey)
}
