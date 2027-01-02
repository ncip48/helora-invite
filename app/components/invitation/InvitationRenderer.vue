<script setup lang="ts">
import type { TemplateConfig } from '#shared/templates/registry'
import type { InvitationRenderData } from '#shared/types/render'
import ClassicElegant from './templates/ClassicElegant.vue'
import ModernMinimalist from './templates/ModernMinimalist.vue'
import Javanese from './templates/Javanese.vue'
import RoyalIslamic from './templates/RoyalIslamic.vue'
import DustyRose from './templates/DustyRose.vue'
import Joglo from './templates/Joglo.vue'
import FeedTheme from './templates/FeedTheme.vue'
import BoardingTheme from './templates/BoardingTheme.vue'
import IslamiTheme from './templates/IslamiTheme.vue'
import EditorialTheme from './templates/EditorialTheme.vue'

/** Pemetaan renderer registry → komponen. Kunci tak dikenal jatuh ke Classic Elegant. */
const COMPONENTS = {
  'classic-elegant': ClassicElegant,
  'modern-minimalist': ModernMinimalist,
  javanese: Javanese,
  'royal-islamic': RoyalIslamic,
  'dusty-rose': DustyRose,
  'joglo': Joglo,
  'feed-theme': FeedTheme,
  'boarding-theme': BoardingTheme,
  'islami-minimalist': IslamiTheme,
  'editorial-theme': EditorialTheme,
} as const

const props = defineProps<{
  data: InvitationRenderData
  config: TemplateConfig
  preview?: boolean
  fullscreen?: boolean
  renderer: string
}>()

const component = computed(
  () => COMPONENTS[props.renderer as keyof typeof COMPONENTS] ?? ClassicElegant,
)
</script>

<template>
  <component :is="component" :data="data" :config="config" :preview="preview" :fullscreen="fullscreen">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </component>
</template>