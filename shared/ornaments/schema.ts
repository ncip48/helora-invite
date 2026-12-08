import { z } from 'zod'
import { ALLOWED_ATTRS, ALLOWED_TAGS, ORNAMENT_CATEGORIES, ORNAMENT_KEY, type SvgNode } from './library'

export const SVG_LIMITS = {
  maxBytes: 2_000_000,
  maxNodes: 3_000,
  maxDepth: 20,
  maxPathLength: 250_000,
  maxTotalPathLength: 1_000_000,
} as const

/** Validasi struktural pohon node SVG sebelum disimpan (lapisan kedua setelah sanitizer). */
export const svgNodeSchema: z.ZodType<SvgNode> = z.lazy(() =>
  z.object({
    t: z.string().refine(
      (t) => ALLOWED_TAGS.has(t),
      'Tag tidak diizinkan.'
    ) as unknown as z.ZodType<SvgNode['t']>,

    a: z.record(
      z.union([
        z.string().max(SVG_LIMITS.maxPathLength),
        z.number().finite()
      ])
    ).refine(
      (a) => Object.keys(a).every((k) => ALLOWED_ATTRS.has(k)),
      'Atribut tidak diizinkan.'
    ),

    c: z.array(svgNodeSchema).max(SVG_LIMITS.maxNodes).optional()
  })
)

const bool = z.preprocess((v) => (v === 'true' || v === true ? true : v === 'false' || v === false ? false : v), z.boolean())
const blank = (v: unknown) => (v === '' || v === null ? undefined : v)

export const ornamentCreateSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(60),
  category: z.enum(ORNAMENT_CATEGORIES),
  key: z.preprocess(blank, z.string().trim().toLowerCase().regex(ORNAMENT_KEY, 'Huruf kecil, angka, tanda hubung (2–41 karakter).').optional()),
  /** Hanya berlaku untuk SVG: true = ikut warna penempatan; false = pertahankan warna asli. */
  recolorable: z.preprocess(blank, bool.default(true))
})
export const ornamentUpdateSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(60),
  category: z.enum(ORNAMENT_CATEGORIES),
  isActive: z.boolean()
})
