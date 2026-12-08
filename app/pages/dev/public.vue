<script setup lang="ts">
import { RENDERERS, RENDERER_KEYS } from '#shared/templates/registry'
import { buildPreviewData } from '#shared/templates/preview-data'

// Memeriksa tampilan publik (gerbang "Buka Undangan", SEO) tanpa database. Di production halaman ini 404.
if (!import.meta.dev) throw createError({ statusCode: 404, statusMessage: 'Not Found' })
definePageMeta({ layout: false })
const route = useRoute()
const key = computed(() => ((RENDERER_KEYS as readonly string[]).includes(String(route.query.r)) ? String(route.query.r) : RENDERER_KEYS[0]) as keyof typeof RENDERERS)
const payload = computed(() => {
  const data = buildPreviewData()
  data.status = 'PUBLISHED'; data.slug = 'andika-dan-sarah'
  if (route.query.guest) { data.guestName = 'Budi Santoso'; data.guestToken = 'tokenContoh123' }
  return { renderer: key.value, config: RENDERERS[key.value].defaultConfig, data }
})
</script>

<template><InvitationPublicView :payload="payload" /></template>
