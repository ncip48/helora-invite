<script setup lang="ts">
import { resolveOrnament, type CustomOrnamentDef } from '#shared/ornaments/library'

/** Satu ornamen (bawaan atau kustom). SVG dirender dari pohon node ber-allowlist; gambar hanya dari URL storage/https. */
const props = defineProps<{ id: string; custom?: Record<string, CustomOrnamentDef> }>()
const r = computed(() => resolveOrnament(props.id, props.custom))
const imgUrl = computed(() => (r.value?.kind === 'image' && /^(\/media\/|https:\/\/)/.test(r.value.url) ? r.value.url : null))
</script>

<template>
  <svg v-if="r?.kind === 'svg'" :viewBox="r.viewBox" class="block h-auto w-full" :fill="r.recolorable ? 'currentColor' : '#000000'" aria-hidden="true" focusable="false">
    <InvitationOrnamentNode v-for="(n, i) in r.nodes" :key="i" :node="n" />
  </svg>
  <img v-else-if="imgUrl && r?.kind === 'image'" :src="imgUrl" alt="" :width="r.width" :height="r.height" class="block h-auto w-full" loading="lazy" decoding="async">
</template>
