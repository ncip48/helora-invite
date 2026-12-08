<script setup lang="ts">
import { ALLOWED_ATTRS, ALLOWED_TAGS, type SvgNode } from '#shared/ornaments/library'

// Rekursif. Allowlist tag & atribut sebagai pertahanan berlapis: data berasal dari kode, bukan input pengguna.
const props = defineProps<{ node: SvgNode }>()
const ok = computed(() => ALLOWED_TAGS.has(props.node.t))
const attrs = computed(() => Object.fromEntries(Object.entries(props.node.a).filter(([k]) => ALLOWED_ATTRS.has(k))))
</script>

<template>
  <component :is="node.t" v-if="ok" v-bind="attrs">
    <OrnamentNode v-for="(child, i) in node.c ?? []" :key="i" :node="child" />
  </component>
</template>
