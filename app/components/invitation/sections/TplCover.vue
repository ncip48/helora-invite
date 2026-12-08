<script setup lang="ts">
import type { CustomOrnamentDef } from '#shared/ornaments/library'
import type { OrnamentPlacement } from '#shared/templates/registry'
import type { InvitationRenderData } from '#shared/types/render'
import type { Flavor } from '~/utils/flavor'

const props = defineProps<{
  data: InvitationRenderData; variant: string; flavor: Flavor; opened: boolean; coverUrl: string | null
  fullscreen?: boolean; ornaments: OrnamentPlacement[]; custom?: Record<string, CustomOrnamentDef>; bgStyle?: Record<string, string>
}>()
defineEmits<{ open: [] }>()
const copy = computed(() => FLAVOR_COPY[props.flavor])
const first = computed(() => props.data.events[0] ?? null)
</script>

<template>
  <header class="tpl-cover" :class="[`tpl-cover-${variant}`, { 'tpl-cover-full': fullscreen }]" :style="bgStyle" data-block="cover">
    <img v-if="coverUrl" :src="coverUrl" alt="" class="tpl-cover-img" fetchpriority="high">
    <div class="tpl-cover-shade" aria-hidden="true" />
    <InvitationSectionsTplOrnaments :items="ornaments" :custom="custom" />
    <div class="tpl-cover-content relative z-10 w-full max-w-md">
      <p class="text-xs font-semibold uppercase tracking-[0.34em] text-white/80">{{ copy.coverEyebrow }}</p>
      <h1 class="tpl-cover-names mt-5">{{ data.coupleNames }}</h1>
      <div v-if="copy.coverGlyph" class="tpl-ornament !text-white/80" aria-hidden="true">❦</div>
      <p v-if="first" class="mt-4 text-lg font-semibold">{{ formatDateId(first.date) }}</p>
      <p v-if="data.guestName" class="mt-8 text-sm text-white/80">Kepada Yth.<br><strong class="text-base text-white">{{ data.guestName }}</strong></p>
      <button v-if="!opened" type="button" class="tpl-btn-light mt-8" @click="$emit('open')">Buka Undangan</button>
    </div>
  </header>
</template>
