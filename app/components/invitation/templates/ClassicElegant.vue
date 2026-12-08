<script setup lang="ts">
import type { RenderConfig } from '#shared/templates/registry'
import type { InvitationRenderData } from '#shared/types/render'

defineProps<{ data: InvitationRenderData; config: RenderConfig; preview?: boolean; fullscreen?: boolean }>()
</script>

<template>
  <InvitationTplDocument :data="data" :config="config" :preview="preview" :fullscreen="fullscreen" flavor="classic" />
</template>
