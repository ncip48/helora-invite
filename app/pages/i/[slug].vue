<script setup lang="ts">
import type { RenderPayload } from '#shared/types/render'

definePageMeta({ layout: false })
const route = useRoute()
const slug = String(route.params.slug)
const { data, error } = await useFetch<RenderPayload>(`/api/public/invitations/${encodeURIComponent(slug)}`, {
  key: `public-${slug}-${String(route.query.to ?? '')}`, query: { to: route.query.to as string | undefined }
})
// Draft/arsip/slug tidak dikenal → 404 yang sama (tidak membocorkan keberadaan undangan).
if (error.value || !data.value) {
  // 404 = draft/arsip/slug tidak dikenal. Gangguan lain (mis. database) tidak boleh menyamar sebagai "tidak ditemukan".
  const notFound = error.value?.statusCode === 404 || !error.value
  throw createError({ statusCode: notFound ? 404 : 503, statusMessage: notFound ? 'Undangan tidak ditemukan.' : 'Layanan sedang bermasalah. Coba lagi sebentar lagi.', fatal: true })
}
</script>

<template>
  <InvitationPublicView :payload="data!" />
</template>
