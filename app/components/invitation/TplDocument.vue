<script setup lang="ts">
import type { DesignBlock, RenderConfig } from '#shared/templates/registry'
import type { InvitationRenderData } from '#shared/types/render'
import type { Flavor } from '~/utils/flavor'

/** Dokumen undangan generik: menyusun blok sesuai config.order dan menerapkan varian/latar/ornamen per blok. */
const props = defineProps<{ data: InvitationRenderData; config: RenderConfig; preview?: boolean; fullscreen?: boolean; flavor: Flavor }>()
const { opened, music, cssVars, coverUrl, target, on, open } = useInvitationRuntime(props)

const D = (b: DesignBlock) => props.config.blocks[b]
const visible = (b: (typeof props.config.order)[number]) => {
  const d = props.data
  switch (b) {
    case 'couple': return true
    case 'events': return d.events.length > 0
    case 'countdown': return on('countdown') && !!target.value
    case 'story': return on('story') && d.stories.length > 0
    case 'gallery': return on('gallery') && d.gallery.length > 0
    case 'gifts': return on('gifts') && d.gifts.length > 0
    case 'rsvp': return on('rsvp')
    case 'wishes': return on('wishes')
  }
}
// URL latar hanya boleh path storage lokal atau https — mencegah injeksi ke CSS url().
const safeCssUrl = (u?: string) => (u && /^(\/media\/|https:\/\/)[^\s"'()\\]+$/.test(u) ? u : null)
/** Nilai warna/sudut sudah divalidasi skema (hex / enum), jadi aman menjadi style. */
function bgStyle(b: DesignBlock): Record<string, string> {
  const bg = D(b).background
  if (bg.kind === 'color') return { background: bg.color }
  if (bg.kind === 'gradient') return { background: `linear-gradient(${bg.angle}deg, ${bg.from}, ${bg.to})` }
  if (bg.kind === 'image') {
    const url = safeCssUrl(props.config.assets?.[bg.imageKey])
    if (!url) return {}
    const a = bg.overlay / 100
    return { backgroundImage: `linear-gradient(rgb(0 0 0 / ${a}), rgb(0 0 0 / ${a})), url("${url}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
  }
  return {}
}
</script>

<template>
  <div class="tpl" :class="flavor === 'classic' ? 'tpl-classic' : 'tpl-modern'" :style="cssVars">
    <InvitationSectionsTplCover :data="data" :variant="D('cover').variant" :flavor="flavor" :opened="opened"
      :cover-url="coverUrl" :fullscreen="fullscreen" :ornaments="D('cover').ornaments" :custom="config.customOrnaments"
      :bg-style="bgStyle('cover')" @open="open" />

    <template v-if="opened">
      <template v-for="id in config.order" :key="id">
        <div v-if="visible(id)" class="tpl-block" :class="{ 'tpl-tone-light': D(id).tone === 'light' }"
          :style="bgStyle(id)" :data-block="id">
          <InvitationSectionsTplOrnaments :items="D(id).ornaments" :custom="config.customOrnaments" />
          <InvitationSectionsTplCouple v-if="id === 'couple'" :data="data" :variant="D(id).variant" :flavor="flavor" />
          <InvitationSectionsTplCountdown v-else-if="id === 'countdown'" :target="target" :variant="D(id).variant" />
          <InvitationSectionsTplEvents v-else-if="id === 'events'" :events="data.events" :variant="D(id).variant" />
          <InvitationSectionsTplStory v-else-if="id === 'story'" :stories="data.stories" :variant="D(id).variant" />
          <InvitationSectionsTplGallery v-else-if="id === 'gallery'" :images="data.gallery" :variant="D(id).variant" />
          <InvitationSectionsTplGifts v-else-if="id === 'gifts'" :gifts="data.gifts" />
          <InvitationSectionsTplRsvp v-else-if="id === 'rsvp'" :data="data" :preview="preview" />
          <InvitationSectionsTplWishes v-else-if="id === 'wishes'" :data="data" :preview="preview" />
        </div>
      </template>

      <InvitationSectionsTplShare v-if="!preview || data.status === 'PUBLISHED'" :data="data" />

      <div class="tpl-block" :class="{ 'tpl-tone-light': D('closing').tone === 'light' }" :style="bgStyle('closing')"
        data-block="closing">
        <InvitationSectionsTplOrnaments :items="D('closing').ornaments" :custom="config.customOrnaments" />
        <InvitationSectionsTplClosing :couple-names="data.coupleNames" :flavor="flavor" />
      </div>
    </template>
    <InvitationSectionsTplMusic ref="music" :music="data.music" />
  </div>
</template>
