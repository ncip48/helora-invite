<script setup lang="ts">
import { ChevronLeft } from 'lucide-vue-next'
import type { RenderPayload } from '#shared/types/render'

// Pratinjau layar penuh untuk anggota undangan (termasuk DRAFT). Otorisasi dilakukan server: /api/invitations/:id/render.
definePageMeta({ layout: false })
useHead({ title: 'Pratinjau', meta: [{ name: 'robots', content: 'noindex, nofollow' }] })
const id = String(useRoute().params.id)
const { data, error } = await useFetch<RenderPayload>(`/api/invitations/${id}/render`, { key: `fullpreview-${id}` })
if (error.value || !data.value) throw createError({ statusCode: 404, statusMessage: 'Undangan tidak ditemukan.', fatal: true })
</script>

<template>
  <div>
    <div class="sticky top-0 z-30 flex items-center justify-between gap-3 bg-ink px-4 py-2.5 text-sm text-white">
      <NuxtLink :to="`/dashboard/invitations/${id}/preview`" class="inline-flex items-center gap-1.5 font-semibold"><ChevronLeft class="icon" aria-hidden="true" /> Kembali ke dashboard</NuxtLink>
      <span class="max-sm:hidden">Mode pratinjau — hanya terlihat oleh anggota undangan</span>
    </div>
    <InvitationRenderer :renderer="data!.renderer" :config="data!.config" :data="data!.data" preview fullscreen />
  </div>
</template>
