<script setup lang="ts">
import { BLOCK_META, DESIGN_BLOCKS, ORNAMENT_SIZES, RENDERERS, RENDERER_KEYS, SLOT_IDS, type TemplateConfig } from '#shared/templates/registry'
import { ORNAMENT_IDS, type CustomOrnamentDef } from '#shared/ornaments/library'
import { buildPreviewData } from '#shared/templates/preview-data'

// Galeri renderer untuk development. Di production halaman ini 404.
// Query: custom=1 menambah ornamen kustom (SVG & gambar) ke cover. r=<renderer> · v=<n> pilih varian ke-n tiap blok · stress=1 latar+ornamen di semua blok · rev=1 urutan dibalik
if (!import.meta.dev) throw createError({ statusCode: 404, statusMessage: 'Not Found' })
useHead({ title: 'Template Preview' })
const route = useRoute()
const key = computed(() => ((RENDERER_KEYS as readonly string[]).includes(String(route.query.r)) ? String(route.query.r) : RENDERER_KEYS[0]) as keyof typeof RENDERERS)
const data = buildPreviewData()

const config = computed<TemplateConfig>(() => {
  const c: TemplateConfig = structuredClone(RENDERERS[key.value].defaultConfig)
  const v = Number(route.query.v ?? -1)
  for (const b of DESIGN_BLOCKS) {
    const variants = BLOCK_META[b].variants
    if (v >= 0 && variants.length) c.blocks[b].variant = variants[v % variants.length]!.id
  }
  if (route.query.rev) c.order = [...c.order].reverse()
  if (route.query.stress) {
    DESIGN_BLOCKS.forEach((b, i) => {
      c.blocks[b].ornaments = [0, 1].map((n) => ({
        id: `st${i}${n}0000`, ornament: ORNAMENT_IDS[(i + n) % ORNAMENT_IDS.length]!, slot: SLOT_IDS[(i * 3 + n * 5) % SLOT_IDS.length]!,
        size: ORNAMENT_SIZES[(i + n) % 3]!, opacity: 70, color: 'accent', flip: n === 1, animation: 'sway'
      }))
      if (b !== 'cover' && i % 2) { c.blocks[b].background = { kind: 'gradient', from: '#1f3a2e', to: '#0d1b2a', angle: 135 }; c.blocks[b].tone = 'light' }
    })
  }
  if (route.query.custom) {
    c.blocks.cover.ornaments = [
      { id: 'cu0001', ornament: 'kustom-svg', slot: 'top-right', size: 'md', opacity: 90, color: 'white', flip: false, animation: 'none' },
      { id: 'cu0002', ornament: 'kustom-gambar', slot: 'bottom-left', size: 'md', opacity: 90, color: 'white', flip: false, animation: 'none' },
      { id: 'cu0003', ornament: 'tidak-ada', slot: 'top-left', size: 'md', opacity: 90, color: 'white', flip: false, animation: 'none' }
    ]
  }
  return c
})
const customOrnaments: Record<string, CustomOrnamentDef> = {
  'kustom-svg': { kind: 'svg', key: 'kustom-svg', name: 'Kustom SVG', category: 'motif', viewBox: '0 0 100 100', recolorable: true, nodes: [{ t: 'circle', a: { cx: 50, cy: 50, r: 40 } }] },
  'kustom-gambar': { kind: 'image', key: 'kustom-gambar', name: 'Kustom Gambar', category: 'floral', url: 'https://cdn.example.com/bunga.webp', width: 600, height: 400 }
}
</script>

<template>
  <div>
    <nav class="flex gap-2 bg-ink p-3" aria-label="Pilih renderer">
      <NuxtLink v-for="k in RENDERER_KEYS" :key="k" :to="`/dev/templates?r=${k}`" class="btn btn-ghost !text-white" :aria-current="key === k ? 'page' : undefined">{{ RENDERERS[k].name }}</NuxtLink>
    </nav>
    <InvitationRenderer :renderer="key" :config="{ ...config, customOrnaments }" :data="data" preview />
  </div>
</template>
