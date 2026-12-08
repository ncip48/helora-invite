<script setup lang="ts">
import { ornamentAspect, resolveOrnament, type CustomOrnamentDef } from '#shared/ornaments/library'
import type { OrnamentPlacement } from '#shared/templates/registry'

const props = defineProps<{ items: OrnamentPlacement[]; custom?: Record<string, CustomOrnamentDef> }>()
const COLOR = { primary: 'var(--tpl-primary)', accent: 'var(--tpl-accent)', text: 'var(--tpl-text)', muted: 'var(--tpl-muted)', white: '#ffffff' } as const
const isWide = (id: string) => { const r = resolveOrnament(id, props.custom); return !!r && ornamentAspect(r) > 2.5 }
/** Kunci yang tak bisa diresolusi (ornamen kustom terhapus/tak dikenal) dilewati agar tidak meninggalkan wadah kosong. */
const shown = computed(() => props.items.filter((o) => resolveOrnament(o.ornament, props.custom)))
const recolorable = (id: string) => { const r = resolveOrnament(id, props.custom); return r?.kind === 'svg' ? r.recolorable : false }
/** Slot kanan dicerminkan horizontal, slot bawah vertikal — ornamen dibuat menghadap kiri-atas. */
const fx = (o: OrnamentPlacement) => (o.slot.includes('right') ? -1 : 1) * (o.flip ? -1 : 1)
const fy = (o: OrnamentPlacement) => (o.slot.includes('bottom') ? -1 : 1)
</script>

<template>
  <div v-if="shown.length" class="tpl-orn-layer" aria-hidden="true">
    <div
      v-for="o in shown" :key="o.id" class="tpl-orn" :class="[`tpl-slot-${o.slot}`, `tpl-orn-${o.size}`, isWide(o.ornament) && 'tpl-orn-wide']"
      :style="{ opacity: o.opacity / 100, ...(recolorable(o.ornament) ? { color: COLOR[o.color] } : {}), '--fx': fx(o), '--fy': fy(o) }"
    >
      <div class="tpl-orn-flip"><div :class="o.animation !== 'none' && `tpl-anim-${o.animation}`"><InvitationOrnamentArt :id="o.ornament" :custom="custom" /></div></div>
    </div>
  </div>
</template>
