<script setup lang="ts">
import { ORNAMENTS, type OrnamentDef } from '#shared/ornaments/library'

const props = defineProps<{ id: string }>()
const def = computed<OrnamentDef | null>(() => (props.id in ORNAMENTS ? ORNAMENTS[props.id as keyof typeof ORNAMENTS] : null))
</script>

<template>
  <svg v-if="def" :viewBox="def.viewBox" class="block h-auto w-full" fill="currentColor" aria-hidden="true"
    focusable="false">
    <OrnamentNode v-for="(n, i) in def.nodes" :key="i" :node="n" />
  </svg>
</template>
