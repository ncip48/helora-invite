<script setup lang="ts">
import type { Flavor } from '~/utils/flavor'
const props = defineProps<{ coupleNames: string; flavor: Flavor }>()
const copy = computed(() => FLAVOR_COPY[props.flavor])
</script>

<template>
  <footer class="tpl-section !pb-28 @md:!pb-36">
    <div v-if="copy.closingGlyph" class="tpl-ornament" aria-hidden="true">❦</div>
    <p class="tpl-muted max-w-md" :class="flavor === 'classic' && 'mx-auto'">{{ copy.closingText }}</p>
    <p class="tpl-title mt-5">{{ coupleNames }}</p>
  </footer>
</template>
