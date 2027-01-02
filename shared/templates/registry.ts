import { z } from 'zod'
import { ORNAMENT_KEY, type CustomOrnamentDef } from '../ornaments/library'

/** Seluruh section yang dikenal renderer. Cover, mempelai, acara, dan penutup selalu tampil. */
export const SECTION_IDS = ['countdown', 'story', 'gallery', 'gifts', 'rsvp', 'wishes'] as const
export type SectionId = (typeof SECTION_IDS)[number]
export const SECTION_LABEL: Record<SectionId, string> = {
  countdown: 'Hitung mundur', story: 'Love story', gallery: 'Galeri', gifts: 'Hadiah', rsvp: 'RSVP', wishes: 'Ucapan'
}

/** Font diizinkan lewat allowlist — admin tidak bisa memasukkan nilai CSS/URL bebas. */
export const FONT_HEADING = {
  cormorant: { label: 'Cormorant Garamond', family: "'Cormorant Garamond', Georgia, serif", google: 'Cormorant+Garamond:wght@400;500;600;700' },
  playfair: { label: 'Playfair Display', family: "'Playfair Display', Georgia, serif", google: 'Playfair+Display:wght@400;600;700' },
  jakarta: { label: 'Plus Jakarta Sans', family: "'Plus Jakarta Sans', system-ui, sans-serif", google: 'Plus+Jakarta+Sans:wght@500;700;800' }
} as const
export const FONT_BODY = {
  lora: { label: 'Lora', family: "'Lora', Georgia, serif", google: 'Lora:wght@400;500;600' },
  jakarta: { label: 'Plus Jakarta Sans', family: "'Plus Jakarta Sans', system-ui, sans-serif", google: 'Plus+Jakarta+Sans:wght@400;500;600' }
} as const
export type HeadingFont = keyof typeof FONT_HEADING
export type BodyFont = keyof typeof FONT_BODY

// Hanya #RRGGBB — nilai ini masuk ke CSS variable/style, jadi tidak boleh berisi apa pun selain warna.
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Gunakan format #RRGGBB.')

// ---------------------------------------------------------------- Model desain (builder)
/** Bagian yang urutannya bisa diatur. Cover selalu pertama; bagikan + penutup selalu terakhir. */
export const ORDERABLE_BLOCKS = ['couple', 'countdown', 'events', 'story', 'gallery', 'gifts', 'rsvp', 'wishes'] as const
export type OrderableBlock = (typeof ORDERABLE_BLOCKS)[number]
export const DESIGN_BLOCKS = ['cover', ...ORDERABLE_BLOCKS, 'closing'] as const
export type DesignBlock = (typeof DESIGN_BLOCKS)[number]

export interface BlockMeta { label: string; /** tidak boleh dimatikan */ locked?: boolean; variants: readonly { id: string; label: string }[] }
export const BLOCK_META: Record<DesignBlock, BlockMeta> = {
  cover: { label: 'Cover', locked: true, variants: [{ id: 'center', label: 'Tengah' }, { id: 'left', label: 'Rata kiri' }, { id: 'framed', label: 'Berbingkai' }] },
  couple: { label: 'Mempelai', locked: true, variants: [{ id: 'stacked', label: 'Bertumpuk' }, { id: 'side', label: 'Berdampingan' }] },
  countdown: { label: 'Hitung mundur', variants: [{ id: 'boxes', label: 'Kotak' }, { id: 'inline', label: 'Satu baris' }] },
  events: { label: 'Acara', locked: true, variants: [{ id: 'cards', label: 'Kartu' }, { id: 'timeline', label: 'Linimasa' }] },
  story: { label: 'Love story', variants: [{ id: 'timeline', label: 'Linimasa' }, { id: 'cards', label: 'Kartu' }] },
  gallery: { label: 'Galeri', variants: [{ id: 'grid', label: 'Grid' }, { id: 'masonry', label: 'Masonry' }, { id: 'carousel', label: 'Geser' }] },
  gifts: { label: 'Hadiah', variants: [] },
  rsvp: { label: 'RSVP', variants: [] },
  wishes: { label: 'Ucapan', variants: [] },
  closing: { label: 'Penutup', locked: true, variants: [] }
}

export const SLOT_IDS = ['top-left', 'top-center', 'top-right', 'left-middle', 'right-middle', 'bottom-left', 'bottom-center', 'bottom-right'] as const
export type SlotId = (typeof SLOT_IDS)[number]
export const SLOT_LABEL: Record<SlotId, string> = {
  'top-left': 'Kiri atas', 'top-center': 'Tengah atas', 'top-right': 'Kanan atas', 'left-middle': 'Kiri tengah',
  'right-middle': 'Kanan tengah', 'bottom-left': 'Kiri bawah', 'bottom-center': 'Tengah bawah', 'bottom-right': 'Kanan bawah'
}
export const ORNAMENT_SIZES = ['sm', 'md', 'lg'] as const
export type OrnamentSize = (typeof ORNAMENT_SIZES)[number]
export const ORNAMENT_ANIMATIONS = ['none', 'sway', 'float', 'fade'] as const
export const ORNAMENT_COLORS = ['primary', 'accent', 'text', 'muted', 'white'] as const
export const ASSET_KEY = /^templates\/[A-Za-z0-9_-]{6,40}\/bg\/[0-9a-f]{24}\.webp$/
export const MAX_ORNAMENTS_PER_BLOCK = 6

export const ornamentPlacementSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{4,16}$/),
  /** Kunci ornamen bawaan atau kustom. Keberadaan ornamen kustom divalidasi server saat menyimpan; renderer melewati kunci tak dikenal. */
  ornament: z.string().regex(ORNAMENT_KEY),
  slot: z.enum(SLOT_IDS),
  size: z.enum(ORNAMENT_SIZES),
  opacity: z.number().int().min(10).max(100),
  color: z.enum(ORNAMENT_COLORS),
  flip: z.boolean(),
  animation: z.enum(ORNAMENT_ANIMATIONS)
})
export type OrnamentPlacement = z.infer<typeof ornamentPlacementSchema>

export const backgroundSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('color'), color: hex }),
  z.object({ kind: z.literal('gradient'), from: hex, to: hex, angle: z.union([z.literal(0), z.literal(90), z.literal(135), z.literal(180)]) }),
  z.object({ kind: z.literal('image'), imageKey: z.string().regex(ASSET_KEY), overlay: z.number().int().min(0).max(80) })
])
export type BlockBackground = z.infer<typeof backgroundSchema>

export const blockDesignSchema = z.object({
  variant: z.string().max(30),
  background: backgroundSchema,
  /** 'light' = teks putih (untuk latar gelap/gambar). */
  tone: z.enum(['default', 'light']),
  ornaments: z.array(ornamentPlacementSchema).max(MAX_ORNAMENTS_PER_BLOCK)
}).refine((b) => new Set(b.ornaments.map((o) => o.id)).size === b.ornaments.length, { message: 'ID ornamen harus unik.' })
export type BlockDesign = z.infer<typeof blockDesignSchema>

export const templateConfigSchema = z.object({
  palette: z.object({ primary: hex, accent: hex, background: hex, surface: hex, text: hex, muted: hex }),
  fontHeading: z.enum(Object.keys(FONT_HEADING) as [HeadingFont, ...HeadingFont[]]),
  fontBody: z.enum(Object.keys(FONT_BODY) as [BodyFont, ...BodyFont[]]),
  sections: z.object({ countdown: z.boolean(), story: z.boolean(), gallery: z.boolean(), gifts: z.boolean(), rsvp: z.boolean(), wishes: z.boolean() }),
  order: z.array(z.enum(ORDERABLE_BLOCKS)).length(ORDERABLE_BLOCKS.length).refine((o) => new Set(o).size === o.length, { message: 'Urutan bagian harus memuat tiap bagian tepat sekali.' }),
  blocks: z.object({
    cover: blockDesignSchema, couple: blockDesignSchema, countdown: blockDesignSchema, events: blockDesignSchema, story: blockDesignSchema,
    gallery: blockDesignSchema, gifts: blockDesignSchema, rsvp: blockDesignSchema, wishes: blockDesignSchema, closing: blockDesignSchema
  })
}).superRefine((c, ctx) => {
  for (const b of DESIGN_BLOCKS) {
    const allowed = BLOCK_META[b].variants.map((v) => v.id)
    const v = c.blocks[b].variant
    if (allowed.length ? !allowed.includes(v) : v !== 'default') ctx.addIssue({ code: 'custom', path: ['blocks', b, 'variant'], message: 'Varian tidak dikenal.' })
  }
})
export type TemplateConfig = z.infer<typeof templateConfigSchema>
/** Config yang dikirim ke renderer: ditambah peta key-aset → URL (dihitung server, tidak disimpan). */
export type RenderConfig = TemplateConfig & { assets?: Record<string, string>; customOrnaments?: Record<string, CustomOrnamentDef> }

export interface RendererDefinition {
  key: string
  name: string
  description: string
  supportedSections: readonly SectionId[]
  defaultConfig: TemplateConfig
}

// ---------------------------------------------------------------- default renderer
const allSections = { countdown: true, story: true, gallery: true, gifts: true, rsvp: true, wishes: true }
const design = (variant: string, ornaments: OrnamentPlacement[] = [], extra: Partial<BlockDesign> = {}): BlockDesign =>
  ({ variant, background: { kind: 'none' }, tone: 'default', ornaments, ...extra })
const orn = (id: string, ornament: OrnamentPlacement['ornament'], slot: SlotId, o: Partial<OrnamentPlacement> = {}): OrnamentPlacement =>
  ({ id, ornament, slot, size: 'md', opacity: 90, color: 'accent', flip: false, animation: 'none', ...o })
const defaultOrder = [...ORDERABLE_BLOCKS]

const classicDefaults: TemplateConfig = {
  palette: { primary: '#5b4636', accent: '#b8893b', background: '#faf6ee', surface: '#ffffff', text: '#3a2f27', muted: '#8a7b6e' },
  fontHeading: 'cormorant', fontBody: 'lora', sections: allSections, order: defaultOrder,
  blocks: {
    cover: design('center', [orn('cvtl01', 'rose-corner', 'top-left', { size: 'lg', color: 'white', animation: 'sway' }), orn('cvbr01', 'rose-corner', 'bottom-right', { size: 'lg', color: 'white', animation: 'sway' })]),
    couple: design('stacked', [orn('cptc01', 'divider-vine', 'top-center', { size: 'md', opacity: 85 })]),
    countdown: design('boxes'), events: design('cards'), story: design('timeline'), gallery: design('grid'),
    gifts: design('default'), rsvp: design('default'), wishes: design('default'),
    closing: design('default', [orn('clbc01', 'leaf-garland', 'bottom-center', { size: 'lg', opacity: 70 })])
  }
}
const modernDefaults: TemplateConfig = {
  palette: { primary: '#0d1b2a', accent: '#ff5a1f', background: '#ffffff', surface: '#f5f3ee', text: '#111827', muted: '#6b7280' },
  fontHeading: 'jakarta', fontBody: 'jakarta', sections: allSections, order: defaultOrder,
  blocks: {
    cover: design('left', [orn('cvtr01', 'sparkles', 'top-right', { color: 'white', animation: 'fade' })]),
    couple: design('side'), countdown: design('boxes'), events: design('cards'), story: design('timeline'), gallery: design('grid'),
    gifts: design('default'), rsvp: design('default'), wishes: design('default'), closing: design('default')
  }
}


/**
 * Membuat default config untuk renderer baru.
 * Menggunakan struktur classic sebagai baseline agar seluruh block selalu tersedia.
 */
function createThemeDefaults(options: {
  palette: TemplateConfig['palette']
  fontHeading: HeadingFont
  fontBody: BodyFont
  lightText?: boolean
}): TemplateConfig {
  const blocks = {} as TemplateConfig['blocks']
  for (const key of DESIGN_BLOCKS) {
    blocks[key] = { ...structuredClone(classicDefaults.blocks[key]), ornaments: [], ...(options.lightText ? { tone: 'light' as const } : {}) }
  }
  return { palette: options.palette, fontHeading: options.fontHeading, fontBody: options.fontBody, sections: { ...allSections }, order: [...defaultOrder], blocks }
}


/** Registry renderer. Menambah renderer baru = menambah entri di sini + komponen di app/components/invitation/templates. */
export const RENDERERS = {
  'classic-elegant': {
    key: 'classic-elegant',
    name: 'Classic Elegant',
    description: 'Tipografi serif, tata letak terpusat, nuansa krem dan emas.',
    supportedSections: SECTION_IDS,
    defaultConfig: classicDefaults,
  },

  'modern-minimalist': {
    key: 'modern-minimalist',
    name: 'Modern Minimalist',
    description: 'Bersih dan lega, sans-serif tebal, fokus pada foto.',
    supportedSections: SECTION_IDS,
    defaultConfig: modernDefaults,
  },

  javanese: {
    key: 'javanese',
    name: 'Javanese Heritage',
    description: 'Nuansa adat Jawa klasik dengan latar hitam pekat dan aksen emas berkilau.',
    supportedSections: SECTION_IDS,
    defaultConfig: createThemeDefaults({
      palette: {
        primary: '#0d0d0d',
        accent: '#d4af37',
        background: '#0d0d0d',
        surface: '#1a1a1a',
        text: '#f5f5f5',
        muted: '#a0a0a0',
      },
      fontHeading: 'playfair',
      fontBody: 'lora',
      lightText: true,
    }),
  },

  'royal-islamic': {
    key: 'royal-islamic',
    name: 'Royal Islamic',
    description: 'Nuansa klasik Islami dengan lengkungan kubah masjid, aksen emas, dan hijau sage.',
    supportedSections: SECTION_IDS,
    defaultConfig: createThemeDefaults({
      palette: {
        primary: '#2A3C24',
        accent: '#C6A969',
        background: '#F9F7F2',
        surface: '#FFFFFF',
        text: '#2A3C24',
        muted: '#5F6F52',
      },
      fontHeading: 'cormorant',
      fontBody: 'jakarta',
    }),
  },

  'dusty-rose': {
    key: 'dusty-rose',
    name: 'Dusty Rose & Gold',
    description: 'Tema mewah dengan sentuhan Dusty Rose dan aksen emas, dilengkapi lengkungan kubah masjid.',
    supportedSections: SECTION_IDS,
    defaultConfig: createThemeDefaults({
      palette: {
        primary: '#5d3a41',
        accent: '#c9a24b',
        background: '#fdf8f3',
        surface: '#ffffff',
        text: '#4b3a3e',
        muted: '#8d757c',
      },
      fontHeading: 'cormorant',
      fontBody: 'jakarta',
    }),
  },
  'joglo': {
    key: 'joglo',
    name: 'Joglo',
    description: 'Adat jawa dengan tema Rumah Joglo.',
    supportedSections: SECTION_IDS,
    defaultConfig: modernDefaults,
  },
  'feed-theme': {
    key: 'feed-theme',
    name: 'Feed Theme',
    description: 'Tema feed media sosial.',
    supportedSections: SECTION_IDS,
    defaultConfig: modernDefaults,
  },
  'boarding-theme': {
    key: 'boarding-theme',
    name: 'Boarding Theme',
    description: 'Tema boarding pass.',
    supportedSections: SECTION_IDS,
    defaultConfig: modernDefaults,
  },
  'islami-minimalist': {
    key: 'islami-minimalist',
    name: 'Islami Minimalist',
    description: 'Tema islam minimalist.',
    supportedSections: SECTION_IDS,
    defaultConfig: modernDefaults,
  }, 'editorial-theme': {
    key: 'editorial-theme',
    name: 'Editorial Theme',
    description: 'Tema newspaper.',
    supportedSections: SECTION_IDS,
    defaultConfig: modernDefaults,
  },
} as const satisfies Record<string, RendererDefinition>

export type RendererKey = keyof typeof RENDERERS
export const RENDERER_KEYS = Object.keys(RENDERERS) as [
  RendererKey,
  ...RendererKey[],
]

export const isRendererKey = (k: string): k is RendererKey =>
  Object.hasOwn(RENDERERS, k)

export const getRenderer = (k: string): RendererDefinition =>
  isRendererKey(k)
    ? RENDERERS[k]
    : RENDERERS['classic-elegant']

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Gabungkan config tersimpan dengan default renderer. Config lama (Phase 5, tanpa order/blocks) otomatis memakai default baru.
 * Bertingkat: (1) config penuh → (2) palet/font/section khusus + blok default → (3) default. Tidak pernah melempar.
 */
export function resolveConfig(renderer: string, raw: unknown): TemplateConfig {
  const def = getRenderer(renderer).defaultConfig
  if (!isObj(raw)) return def
  const rawBlocks = isObj(raw.blocks) ? raw.blocks : {}
  const blocks = Object.fromEntries(DESIGN_BLOCKS.map((b) => [b, { ...def.blocks[b], ...(isObj(rawBlocks[b]) ? rawBlocks[b] : {}) }]))
  const merged = {
    ...def, ...(raw as object),
    palette: { ...def.palette, ...(isObj(raw.palette) ? raw.palette : {}) },
    sections: { ...def.sections, ...(isObj(raw.sections) ? raw.sections : {}) },
    order: raw.order ?? def.order, blocks
  }
  const full = templateConfigSchema.safeParse(merged)
  if (full.success) return full.data
  const partial = templateConfigSchema.safeParse({ ...merged, order: def.order, blocks: def.blocks })
  return partial.success ? partial.data : def
}

/** Seluruh kunci ornamen yang dipakai config (bawaan + kustom). */
export function collectOrnamentKeys(c: TemplateConfig): string[] {
  return [...new Set(DESIGN_BLOCKS.flatMap((b) => c.blocks[b].ornaments.map((o) => o.ornament)))]
}

/** Seluruh key aset gambar yang dirujuk config (latar blok bergambar). */
export function collectAssetKeys(c: TemplateConfig): string[] {
  return DESIGN_BLOCKS.flatMap((b) => { const bg = c.blocks[b].background; return bg.kind === 'image' ? [bg.imageKey] : [] })
}

/** CSS variable untuk wrapper template. Nilai sudah divalidasi (hex / allowlist), aman dipakai sebagai style. */
export function configToCssVars(c: TemplateConfig): Record<string, string> {
  return {
    '--tpl-primary': c.palette.primary, '--tpl-accent': c.palette.accent, '--tpl-bg': c.palette.background,
    '--tpl-surface': c.palette.surface, '--tpl-text': c.palette.text, '--tpl-muted': c.palette.muted,
    '--tpl-font-heading': FONT_HEADING[c.fontHeading].family, '--tpl-font-body': FONT_BODY[c.fontBody].family
  }
}
export const googleFontsHref = (c: TemplateConfig) =>
  `https://fonts.googleapis.com/css2?family=${[...new Set([FONT_HEADING[c.fontHeading].google, FONT_BODY[c.fontBody].google])].join('&family=')}&display=swap`
